'use strict';

/*
 * Potentiometer-based temperature simulation input.
 * The potentiometer does not measure temperature; it represents
 * an adjustable temperature value for the Smart Fridge prototype.
 */

function createTemperatureInput(hardwareAdapter, config) {
    var settings = config.temperatureSimulation;
    var adcSettings = config.board;

    function clamp(value, minimum, maximum) {
        return Math.max(minimum, Math.min(maximum, value));
    }

    function read() {
        var rawValue = hardwareAdapter.readTemperatureRaw();
        var rawRange = settings.rawMaximum - settings.rawMinimum;
        var voltage;
        var potentiometerPosition;
        var temperatureC;

        if (rawRange <= 0) {
            throw new Error('Invalid potentiometer raw range in config.js.');
        }

        if (typeof rawValue !== 'number' || !isFinite(rawValue)) {
            throw new Error('The analog input returned an invalid value.');
        }

        rawValue = clamp(rawValue, settings.rawMinimum, settings.rawMaximum);

        // Convert the normalized ADC reading to the measured input voltage.
        voltage = (rawValue / adcSettings.adcMaximumRawValue) *
            adcSettings.adcReferenceVoltageV;

        // Convert the measured voltage to the potentiometer position (0.0 to 1.0).
        potentiometerPosition = voltage / settings.potentiometerSupplyVoltageV;
        potentiometerPosition = clamp(potentiometerPosition, 0, 1);

        // Map the potentiometer position to the simulated refrigerator temperature.
        temperatureC = settings.minimumTemperatureC +
            potentiometerPosition *
            (settings.maximumTemperatureC - settings.minimumTemperatureC);

        return {
            rawValue: rawValue,
            inputVoltageV: voltage,
            position: potentiometerPosition,
            temperatureC: Math.round(temperatureC * 10) / 10
        };
    }

    return {
        read: read
    };
}

module.exports = {
    createTemperatureInput: createTemperatureInput
};
