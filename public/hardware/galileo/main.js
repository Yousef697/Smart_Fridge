'use strict';

/*
 * Smart Fridge hardware prototype entry point.
 *
 * Computer development:
 *   node hardware/galileo/main.js --mode simulation
 *
 * Intel Galileo Gen 2:
 *   node hardware/galileo/main.js --mode hardware
 */

var config = require('./config');
var simulationAdapterModule = require('./adapters/simulation_adapter');
var temperatureInputModule = require('./temperature_input');
var indicatorsModule = require('./indicators');
var controllerModule = require('./smart_fridge_controller');
var commandInputModule = require('./door_command_input');

function getMode(argumentsList) {
    var index;
    var argument;

    for (index = 0; index < argumentsList.length; index += 1) {
        argument = argumentsList[index];

        if (argument.indexOf('--mode=') === 0) {
            return argument.substring('--mode='.length).toLowerCase();
        }

        if (argument === '--mode' && argumentsList[index + 1]) {
            return String(argumentsList[index + 1]).toLowerCase();
        }
    }

    return config.defaultMode;
}

function createHardwareAdapter(mode) {
    if (mode === 'simulation') {
        return simulationAdapterModule.createSimulationAdapter(config);
    }

    if (mode === 'hardware') {
        return require('./adapters/mraa_adapter').createMraaAdapter(config);
    }

    throw new Error(
        'Unsupported mode: ' + mode + '. Use --mode simulation or --mode hardware.'
    );
}

function startApplication() {
    var mode = getMode(process.argv.slice(2));
    var hardwareAdapter = null;
    var temperatureInput;
    var indicators;
    var controller;
    var commandInput;
    var shutdownRequested = false;

    function shutdown(exitCode) {
        if (shutdownRequested) {
            return;
        }

        shutdownRequested = true;
        console.log('\nStopping Smart Fridge prototype...');

        if (controller) {
            controller.stop();
        }

        if (commandInput) {
            commandInput.close();
        }

        if (indicators) {
            indicators.turnAllOff();
        }

        if (hardwareAdapter) {
            hardwareAdapter.close();
        }

        console.log('Smart Fridge prototype stopped safely.');
        process.exit(exitCode || 0);
    }

    process.on('SIGINT', function () {
        shutdown(0);
    });

    process.on('SIGTERM', function () {
        shutdown(0);
    });

    try {
        hardwareAdapter = createHardwareAdapter(mode);
        temperatureInput = temperatureInputModule.createTemperatureInput(
            hardwareAdapter,
            config
        );
        indicators = indicatorsModule.createIndicators(hardwareAdapter, config);
        controller = controllerModule.createSmartFridgeController(
            hardwareAdapter,
            temperatureInput,
            indicators,
            config
        );
        commandInput = commandInputModule.createDoorCommandInput(
            hardwareAdapter,
            controller,
            mode,
            function () { shutdown(0); }
        );
    } catch (error) {
        console.error('\n[STARTUP ERROR] ' + error.message);

        if (hardwareAdapter) {
            hardwareAdapter.close();
        }

        process.exit(1);
        return;
    }

    console.log('\n' + config.appName);
    console.log('Selected mode: ' + mode.toUpperCase());

    if (mode === 'simulation') {
        console.log('Potentiometer input is simulated through TEMP or POT commands.');
    } else {
        console.log('Temperature input is read from the physical potentiometer on Galileo.');
        console.log('Door state remains a terminal simulation until a reed switch is available.');
    }

    indicators.runStartupTest(function () {
        if (shutdownRequested) {
            return;
        }

        controller.start();
        commandInput.start();
    });
}

startApplication();
