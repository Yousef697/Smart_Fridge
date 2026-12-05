'use strict';

/*
 * Smart Fridge - Intel Galileo Gen 2
 * Centralized hardware and application configuration.
 *
 * Change physical pin assignments in this file only.
 * Do not hard-code pin numbers in other source files.
 */

module.exports = {

    appName: 'Smart Fridge Hardware Prototype',

    // The default mode is safe for development computers without Galileo.
    defaultMode: 'simulation',

    // Physical pin assignments used by the MRAA adapter.
    pins: {
        temperatureInputAioChannel: 0, // A0: potentiometer input
        greenStatusLedGpio: 4,        // D4: system running indicator
        doorStatusLedGpio: 7,         // D7: door open indicator
        alarmIndicatorPwm: 3          // D3: PWM alarm indicator
    },

    // Galileo Gen 2 capabilities and ADC scaling used by this prototype.
    board: {
        supportedAioChannels: [0, 1, 2, 3, 4, 5],
        supportedPwmPins: [3, 5, 6, 9, 10, 11],
        adcReadBits: 10,
        adcMaximumRawValue: 1023,
        adcReferenceVoltageV: 5.0
    },

    // The potentiometer is used as a temperature simulation input.
    // It does NOT measure the actual refrigerator temperature.
    temperatureSimulation: {
        rawMinimum: 0,
        rawMaximum: 1023,
        potentiometerSupplyVoltageV: 5.0,
        minimumTemperatureC: 0,
        maximumTemperatureC: 20,
        initialTemperatureC: 4
    },

    // Smart Fridge monitoring thresholds.
    thresholds: {
        temperatureAlarmOnC: 8.0,
        temperatureAlarmOffC: 7.5,
        maximumDoorOpenTimeMs: 60000
    },

    // Application timing settings.
    timing: {
        sensorPollingIntervalMs: 250,
        statusReportIntervalMs: 2000,
        alarmBlinkIntervalMs: 500,
        startupIndicatorDurationMs: 400
    },

    // Alarm indicator behavior.
    indicators: {
        pwmPeriodMs: 10,
        doorOnlyAlarmBrightness: 0.45,
        minimumTemperatureAlarmBrightness: 0.30,
        maximumTemperatureAlarmBrightness: 1.0,
        brightnessChangeTolerance: 0.02
    }

};
