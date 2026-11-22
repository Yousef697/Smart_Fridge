'use strict';

/*
 * Simulation adapter for development computers.
 * It replaces physical MRAA hardware with terminal-controlled values.
 */

function createSimulationAdapter(config) {
    var temperatureRawValue;
    var outputStates = {
        green: false,
        door: false,
        alarmBrightness: 0
    };

    var lastLoggedOutputs = {
        green: null,
        door: null,
        alarmBrightness: null
    };

    function clamp(value, minimum, maximum) {
        return Math.max(minimum, Math.min(maximum, value));
    }

    function temperatureToRaw(temperatureC) {
        var temperatureSettings = config.temperatureSimulation;
        var temperatureRange = temperatureSettings.maximumTemperatureC -
            temperatureSettings.minimumTemperatureC;
        var ratio;

        if (temperatureRange <= 0) {
            throw new Error('Invalid temperature simulation range in config.js.');
        }

        ratio = (temperatureC - temperatureSettings.minimumTemperatureC) / temperatureRange;
        ratio = clamp(ratio, 0, 1);

        return Math.round(
            temperatureSettings.rawMinimum +
            ratio * (temperatureSettings.rawMaximum - temperatureSettings.rawMinimum)
        );
    }

    function logOutputChange(label, value, previousValue) {
        if (value !== previousValue) {
            console.log('[SIMULATION] ' + label + ': ' + value);
        }
    }

    temperatureRawValue = temperatureToRaw(
        config.temperatureSimulation.initialTemperatureC
    );

    return {
        mode: 'simulation',

        readTemperatureRaw: function () {
            return temperatureRawValue;
        },

        setTemperatureRaw: function (rawValue) {
            var numericValue = Number(rawValue);
            var rawSettings = config.temperatureSimulation;

            if (!isFinite(numericValue) || Math.floor(numericValue) !== numericValue) {
                throw new Error('Potentiometer raw value must be an integer.');
            }

            if (numericValue < rawSettings.rawMinimum || numericValue > rawSettings.rawMaximum) {
                throw new Error(
                    'Potentiometer raw value must be between ' +
                    rawSettings.rawMinimum + ' and ' + rawSettings.rawMaximum + '.'
                );
            }

            temperatureRawValue = numericValue;
        },

        setTemperatureC: function (temperatureC) {
            var numericValue = Number(temperatureC);
            var settings = config.temperatureSimulation;

            if (!isFinite(numericValue)) {
                throw new Error('Temperature must be a valid number.');
            }

            if (numericValue < settings.minimumTemperatureC ||
                numericValue > settings.maximumTemperatureC) {
                throw new Error(
                    'Simulated temperature must be between ' +
                    settings.minimumTemperatureC + ' and ' +
                    settings.maximumTemperatureC + ' C.'
                );
            }

            temperatureRawValue = temperatureToRaw(numericValue);
        },

        writeGreenLed: function (isOn) {
            outputStates.green = Boolean(isOn);
            logOutputChange(
                'Green status LED',
                outputStates.green ? 'ON' : 'OFF',
                lastLoggedOutputs.green
            );
            lastLoggedOutputs.green = outputStates.green ? 'ON' : 'OFF';
        },

        writeDoorLed: function (isOn) {
            outputStates.door = Boolean(isOn);
            logOutputChange(
                'Yellow door LED',
                outputStates.door ? 'ON' : 'OFF',
                lastLoggedOutputs.door
            );
            lastLoggedOutputs.door = outputStates.door ? 'ON' : 'OFF';
        },

        writeAlarmLed: function (brightness) {
            var normalizedBrightness = clamp(Number(brightness) || 0, 0, 1);
            var roundedBrightness = Math.round(normalizedBrightness * 100) / 100;

            outputStates.alarmBrightness = roundedBrightness;

            if (lastLoggedOutputs.alarmBrightness === null ||
                Math.abs(roundedBrightness - lastLoggedOutputs.alarmBrightness) >=
                config.indicators.brightnessChangeTolerance) {
                console.log(
                    '[SIMULATION] Red alarm LED brightness: ' +
                    Math.round(roundedBrightness * 100) + '%'
                );
                lastLoggedOutputs.alarmBrightness = roundedBrightness;
            }
        },

        getOutputStates: function () {
            return {
                green: outputStates.green,
                door: outputStates.door,
                alarmBrightness: outputStates.alarmBrightness
            };
        },

        close: function () {
            this.writeGreenLed(false);
            this.writeDoorLed(false);
            this.writeAlarmLed(0);
            console.log('[SIMULATION] Virtual hardware adapter closed.');
        }
    };
}

module.exports = {
    createSimulationAdapter: createSimulationAdapter
};
