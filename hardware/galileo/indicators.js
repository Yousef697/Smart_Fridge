'use strict';

/*
 * Smart Fridge LED indicator controller.
 * This module contains output behavior only; it does not contain pin numbers.
 */

function createIndicators(hardwareAdapter, config) {
    var currentOutputs = {
        greenOn: null,
        doorOn: null,
        alarmBrightness: null
    };

    function writeGreen(isOn) {
        var normalizedState = Boolean(isOn);

        if (currentOutputs.greenOn !== normalizedState) {
            hardwareAdapter.writeGreenLed(normalizedState);
            currentOutputs.greenOn = normalizedState;
        }
    }

    function writeDoor(isOn) {
        var normalizedState = Boolean(isOn);

        if (currentOutputs.doorOn !== normalizedState) {
            hardwareAdapter.writeDoorLed(normalizedState);
            currentOutputs.doorOn = normalizedState;
        }
    }

    function writeAlarm(brightness) {
        var normalizedBrightness = Math.max(0, Math.min(1, Number(brightness) || 0));
        var tolerance = config.indicators.brightnessChangeTolerance;

        if (currentOutputs.alarmBrightness === null ||
            Math.abs(normalizedBrightness - currentOutputs.alarmBrightness) >= tolerance) {
            hardwareAdapter.writeAlarmLed(normalizedBrightness);
            currentOutputs.alarmBrightness = normalizedBrightness;
        }
    }

    function turnAllOff() {
        writeGreen(false);
        writeDoor(false);
        writeAlarm(0);
    }

    function runStartupTest(done) {
        var startupSteps = [
            { name: 'Green system status LED', action: function () { writeGreen(true); } },
            { name: 'Yellow door status LED', action: function () { writeDoor(true); } },
            { name: 'Red PWM alarm indicator', action: function () { writeAlarm(0.5); } }
        ];
        var stepIndex = 0;
        var stepDuration = config.timing.startupIndicatorDurationMs;

        turnAllOff();
        console.log('\nStarting Smart Fridge indicator self-test...');

        function runNextStep() {
            turnAllOff();

            if (stepIndex >= startupSteps.length) {
                console.log('Indicator self-test completed.');
                if (typeof done === 'function') {
                    done();
                }
                return;
            }

            console.log('Testing ' + startupSteps[stepIndex].name + '...');
            startupSteps[stepIndex].action();
            stepIndex += 1;
            setTimeout(runNextStep, stepDuration);
        }

        runNextStep();
    }

    function update(state) {
        writeGreen(state.systemRunning);
        writeDoor(state.doorOpen);
        writeAlarm(state.alarmLedBrightness);
    }

    return {
        runStartupTest: runStartupTest,
        update: update,
        turnAllOff: turnAllOff
    };
}

module.exports = {
    createIndicators: createIndicators
};
