'use strict';

/*
 * Intel Galileo Gen 2 hardware adapter.
 * This file is loaded only when hardware mode is selected.
 */

function ensureMraaSuccess(result, operationName) {
    if (typeof result === 'number' && result < 0) {
        throw new Error(operationName + ' failed with MRAA error code ' + result + '.');
    }
}

function createMraaAdapter(config) {
    var mraa;
    var temperatureInput;
    var greenStatusLed;
    var doorStatusLed;
    var alarmIndicatorPwm;
    var initialized = false;

    validatePinConfiguration(config);

    try {
        mraa = require('mraa');
    } catch (error) {
        throw new Error(
            'The MRAA library could not be loaded. Run hardware mode on Intel Galileo ' +
            'with MRAA installed. Original error: ' + error.message
        );
    }

    try {
        // Create the analog input used by the potentiometer.
        temperatureInput = new mraa.Aio(
            config.pins.temperatureInputAioChannel
        );

        // Create and configure the green status LED output.
        greenStatusLed = new mraa.Gpio(config.pins.greenStatusLedGpio);
        ensureMraaSuccess(
            greenStatusLed.dir(mraa.DIR_OUT),
            'Configure green status LED GPIO'
        );
        ensureMraaSuccess(greenStatusLed.write(0), 'Turn green status LED OFF');

        // Create and configure the yellow door status LED output.
        doorStatusLed = new mraa.Gpio(config.pins.doorStatusLedGpio);
        ensureMraaSuccess(
            doorStatusLed.dir(mraa.DIR_OUT),
            'Configure yellow door status LED GPIO'
        );
        ensureMraaSuccess(doorStatusLed.write(0), 'Turn yellow door status LED OFF');

        // Create and configure the red PWM alarm indicator.
        alarmIndicatorPwm = new mraa.Pwm(config.pins.alarmIndicatorPwm);
        ensureMraaSuccess(
            alarmIndicatorPwm.period_ms(config.indicators.pwmPeriodMs),
            'Configure alarm LED PWM period'
        );
        ensureMraaSuccess(
            alarmIndicatorPwm.write(0.0),
            'Set alarm LED initial brightness'
        );
        ensureMraaSuccess(
            alarmIndicatorPwm.enable(true),
            'Enable alarm LED PWM output'
        );

        initialized = true;
    } catch (error) {
        safeShutdown();
        throw new Error('Hardware initialization failed: ' + error.message);
    }

    function validatePinConfiguration(currentConfig) {
        var pins = currentConfig.pins;
        var board = currentConfig.board;
        var gpioPins = [pins.greenStatusLedGpio, pins.doorStatusLedGpio];

        if (board.supportedAioChannels.indexOf(pins.temperatureInputAioChannel) === -1) {
            throw new Error(
                'AIO channel ' + pins.temperatureInputAioChannel +
                ' is not listed as supported by this Galileo configuration.'
            );
        }

        if (currentConfig.temperatureSimulation.potentiometerSupplyVoltageV >
            board.adcReferenceVoltageV) {
            throw new Error(
                'The configured potentiometer supply voltage exceeds the configured ' +
                'ADC reference voltage. Check the wiring and config.js before powering the board.'
            );
        }

        if (board.adcMaximumRawValue <= 0 || board.adcReferenceVoltageV <= 0) {
            throw new Error('Invalid ADC scaling settings in config.js.');
        }

        if (board.supportedPwmPins.indexOf(pins.alarmIndicatorPwm) === -1) {
            throw new Error(
                'D' + pins.alarmIndicatorPwm +
                ' is not configured as a supported PWM pin. Choose a supported PWM pin ' +
                'and update config.js.'
            );
        }

        if (gpioPins[0] === gpioPins[1] ||
            gpioPins[0] === pins.alarmIndicatorPwm ||
            gpioPins[1] === pins.alarmIndicatorPwm) {
            throw new Error('Each LED must use a different physical pin.');
        }
    }

    function safeShutdown() {
        if (greenStatusLed) {
            try { greenStatusLed.write(0); } catch (ignoreGreenError) {}
        }

        if (doorStatusLed) {
            try { doorStatusLed.write(0); } catch (ignoreDoorError) {}
        }

        if (alarmIndicatorPwm) {
            try { alarmIndicatorPwm.write(0.0); } catch (ignorePwmWriteError) {}
            try { alarmIndicatorPwm.enable(false); } catch (ignorePwmDisableError) {}
        }
    }

    return {
        mode: 'hardware',

        readTemperatureRaw: function () {
            var value = temperatureInput.read();

            if (typeof value !== 'number' || !isFinite(value) || value < 0) {
                throw new Error('Unable to read a valid AIO value from the potentiometer.');
            }

            return value;
        },

        writeGreenLed: function (isOn) {
            ensureMraaSuccess(
                greenStatusLed.write(isOn ? 1 : 0),
                'Update green status LED'
            );
        },

        writeDoorLed: function (isOn) {
            ensureMraaSuccess(
                doorStatusLed.write(isOn ? 1 : 0),
                'Update yellow door status LED'
            );
        },

        writeAlarmLed: function (brightness) {
            var normalizedBrightness = Math.max(0, Math.min(1, Number(brightness) || 0));
            ensureMraaSuccess(
                alarmIndicatorPwm.write(normalizedBrightness),
                'Update red alarm LED PWM brightness'
            );
        },

        close: function () {
            if (initialized) {
                safeShutdown();
                initialized = false;
            }
        }
    };
}

module.exports = {
    createMraaAdapter: createMraaAdapter
};
