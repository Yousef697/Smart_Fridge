'use strict';

/*
 * Smart Fridge controller logic.
 * This module is independent of MRAA and physical pin assignments.
 */

function getTemperatureAlarmState(previousState, temperatureC, thresholds) {
    if (!previousState && temperatureC >= thresholds.temperatureAlarmOnC) {
        return true;
    }

    if (previousState && temperatureC <= thresholds.temperatureAlarmOffC) {
        return false;
    }

    return Boolean(previousState);
}

function isDoorAlarmDue(doorOpen, doorOpenedAt, currentTime, maximumDoorOpenTimeMs) {
    if (!doorOpen || doorOpenedAt === null) {
        return false;
    }

    return (currentTime - doorOpenedAt) >= maximumDoorOpenTimeMs;
}

function createSmartFridgeController(hardwareAdapter, temperatureInput, indicators, config) {
    var state = {
        systemRunning: false,
        temperatureC: null,
        temperatureRawValue: null,
        temperatureValid: false,
        doorOpen: false,
        doorOpenedAt: null,
        temperatureAlarmActive: false,
        doorAlarmActive: false,
        sensorAlarmActive: false,
        alarmActive: false,
        alarmReason: 'NONE',
        alarmLedBrightness: 0
    };

    var pollingTimer = null;
    var statusTimer = null;
    var lastAlarmBlinkAt = 0;
    var alarmBlinkOn = false;
    var lastLoggedAlarmReason = null;
    var isStopped = false;

    function clamp(value, minimum, maximum) {
        return Math.max(minimum, Math.min(maximum, value));
    }

    function calculateTemperatureAlarmBrightness(temperatureC) {
        var thresholds = config.thresholds;
        var indicatorSettings = config.indicators;
        var temperatureRange = config.temperatureSimulation.maximumTemperatureC -
            thresholds.temperatureAlarmOnC;
        var severity;

        if (temperatureRange <= 0) {
            return indicatorSettings.maximumTemperatureAlarmBrightness;
        }

        severity = (temperatureC - thresholds.temperatureAlarmOnC) / temperatureRange;
        severity = clamp(severity, 0, 1);

        return indicatorSettings.minimumTemperatureAlarmBrightness +
            severity * (
                indicatorSettings.maximumTemperatureAlarmBrightness -
                indicatorSettings.minimumTemperatureAlarmBrightness
            );
    }

    function updateTemperatureAlarm(temperatureC) {
        // Use hysteresis to prevent alarm flickering near the temperature threshold.
        state.temperatureAlarmActive = getTemperatureAlarmState(
            state.temperatureAlarmActive,
            temperatureC,
            config.thresholds
        );
    }

    function updateDoorAlarm(currentTime) {
        state.doorAlarmActive = isDoorAlarmDue(
            state.doorOpen,
            state.doorOpenedAt,
            currentTime,
            config.thresholds.maximumDoorOpenTimeMs
        );
    }

    function updateAlarmState(currentTime) {
        var reasons = [];
        var requestedBrightness = 0;

        updateDoorAlarm(currentTime);

        state.sensorAlarmActive = !state.temperatureValid;
        state.alarmActive = state.temperatureAlarmActive ||
            state.doorAlarmActive || state.sensorAlarmActive;

        if (state.temperatureAlarmActive) {
            reasons.push('HIGH_TEMPERATURE');
        }

        if (state.doorAlarmActive) {
            reasons.push('DOOR_OPEN_TOO_LONG');
        }

        if (state.sensorAlarmActive) {
            reasons.push('TEMPERATURE_INPUT_ERROR');
        }

        state.alarmReason = reasons.length > 0 ? reasons.join(' + ') : 'NONE';

        if (!state.alarmActive) {
            alarmBlinkOn = false;
            state.alarmLedBrightness = 0;
            return;
        }

        if (currentTime - lastAlarmBlinkAt >= config.timing.alarmBlinkIntervalMs) {
            alarmBlinkOn = !alarmBlinkOn;
            lastAlarmBlinkAt = currentTime;
        }

        if (state.sensorAlarmActive) {
            requestedBrightness = config.indicators.maximumTemperatureAlarmBrightness;
        } else if (state.temperatureAlarmActive) {
            requestedBrightness = calculateTemperatureAlarmBrightness(state.temperatureC);
        } else {
            requestedBrightness = config.indicators.doorOnlyAlarmBrightness;
        }

        state.alarmLedBrightness = alarmBlinkOn ? requestedBrightness : 0;
    }

    function refresh() {
        var reading;
        var currentTime = Date.now();

        if (isStopped) {
            return;
        }

        try {
            reading = temperatureInput.read();
            state.temperatureRawValue = reading.rawValue;
            state.temperatureC = reading.temperatureC;
            state.temperatureValid = true;
            updateTemperatureAlarm(state.temperatureC);
        } catch (error) {
            state.temperatureValid = false;
            console.error('[SENSOR ERROR] ' + error.message);
        }

        updateAlarmState(currentTime);

        indicators.update({
            systemRunning: state.systemRunning,
            doorOpen: state.doorOpen,
            alarmLedBrightness: state.alarmLedBrightness
        });
    }

    function setDoorState(isOpen) {
        var requestedState = Boolean(isOpen);

        if (state.doorOpen === requestedState) {
            console.log('Door state is already ' + (requestedState ? 'OPEN' : 'CLOSED') + '.');
            return;
        }

        state.doorOpen = requestedState;
        state.doorOpenedAt = requestedState ? Date.now() : null;

        console.log('Door state changed to ' + (requestedState ? 'OPEN' : 'CLOSED') + '.');
        refresh();
    }

    function getDoorOpenDurationMs(currentTime) {
        if (!state.doorOpen || state.doorOpenedAt === null) {
            return 0;
        }

        return Math.max(0, currentTime - state.doorOpenedAt);
    }

    function getStatus() {
        var currentTime = Date.now();
        var doorOpenDurationMs = getDoorOpenDurationMs(currentTime);
        var remainingDoorTimeMs = state.doorOpen ? Math.max(
            0,
            config.thresholds.maximumDoorOpenTimeMs - doorOpenDurationMs
        ) : config.thresholds.maximumDoorOpenTimeMs;

        return {
            mode: hardwareAdapter.mode,
            systemRunning: state.systemRunning,
            temperatureC: state.temperatureC,
            temperatureRawValue: state.temperatureRawValue,
            temperatureValid: state.temperatureValid,
            doorOpen: state.doorOpen,
            doorOpenDurationMs: doorOpenDurationMs,
            remainingDoorTimeMs: remainingDoorTimeMs,
            temperatureAlarmActive: state.temperatureAlarmActive,
            doorAlarmActive: state.doorAlarmActive,
            sensorAlarmActive: state.sensorAlarmActive,
            alarmActive: state.alarmActive,
            alarmReason: state.alarmReason
        };
    }

    function printStatus() {
        var status = getStatus();
        var temperatureText = status.temperatureValid ?
            status.temperatureC.toFixed(1) + ' C (simulated)' :
            'Unavailable';

        console.log('\n========== SMART FRIDGE STATUS ==========');
        console.log('Mode: ' + status.mode.toUpperCase());
        console.log('System: ' + (status.systemRunning ? 'RUNNING' : 'STOPPED'));
        console.log('Simulated temperature: ' + temperatureText);
        console.log('Door: ' + (status.doorOpen ? 'OPEN' : 'CLOSED'));

        if (status.doorOpen) {
            console.log('Door open duration: ' +
                Math.floor(status.doorOpenDurationMs / 1000) + ' seconds');
        }

        console.log('Alarm: ' + (status.alarmActive ? 'ACTIVE' : 'INACTIVE'));
        console.log('Alarm reason: ' + status.alarmReason);
        console.log('========================================\n');
    }

    function reportStatus() {
        var status = getStatus();

        console.log(
            '[STATUS] Temperature: ' +
            (status.temperatureValid ? status.temperatureC.toFixed(1) + ' C' : 'ERROR') +
            ' | Door: ' + (status.doorOpen ? 'OPEN' : 'CLOSED') +
            ' | Alarm: ' + (status.alarmActive ? status.alarmReason : 'OFF')
        );
    }

    function start() {
        if (state.systemRunning) {
            return;
        }

        isStopped = false;
        state.systemRunning = true;
        lastAlarmBlinkAt = Date.now();
        alarmBlinkOn = false;

        refresh();
        pollingTimer = setInterval(refresh, config.timing.sensorPollingIntervalMs);
        statusTimer = setInterval(reportStatus, config.timing.statusReportIntervalMs);

        console.log('\nSmart Fridge monitoring started.');
    }

    function stop() {
        if (isStopped) {
            return;
        }

        isStopped = true;
        state.systemRunning = false;

        if (pollingTimer) {
            clearInterval(pollingTimer);
            pollingTimer = null;
        }

        if (statusTimer) {
            clearInterval(statusTimer);
            statusTimer = null;
        }

        indicators.update({
            systemRunning: false,
            doorOpen: false,
            alarmLedBrightness: 0
        });
    }

    return {
        start: start,
        stop: stop,
        refresh: refresh,
        setDoorState: setDoorState,
        getStatus: getStatus,
        printStatus: printStatus
    };
}

module.exports = {
    createSmartFridgeController: createSmartFridgeController,
    getTemperatureAlarmState: getTemperatureAlarmState,
    isDoorAlarmDue: isDoorAlarmDue,
    calculateTemperatureAlarmBrightness: function (temperatureC, config) {
        var temperatureRange = config.temperatureSimulation.maximumTemperatureC -
            config.thresholds.temperatureAlarmOnC;
        var severity;

        if (temperatureRange <= 0) {
            return config.indicators.maximumTemperatureAlarmBrightness;
        }

        severity = (temperatureC - config.thresholds.temperatureAlarmOnC) /
            temperatureRange;
        severity = Math.max(0, Math.min(1, severity));

        return config.indicators.minimumTemperatureAlarmBrightness +
            severity * (
                config.indicators.maximumTemperatureAlarmBrightness -
                config.indicators.minimumTemperatureAlarmBrightness
            );
    }
};
