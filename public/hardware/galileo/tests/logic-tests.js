'use strict';

/*
 * Hardware-independent tests for Smart Fridge temperature and alarm logic.
 * Run from the project root with:
 * node hardware/galileo/tests/logic-tests.js
 */

var assert = require('assert');
var config = require('../config');
var temperatureInputModule = require('../temperature_input');
var simulationAdapterModule = require('../adapters/simulation_adapter');
var controllerLogic = require('../smart_fridge_controller');

var passedTests = 0;

function runTest(testName, testFunction) {
    testFunction();
    passedTests += 1;
    console.log('[PASS] ' + testName);
}

function createFakeAdapter(rawValue) {
    return {
        mode: 'test',
        readTemperatureRaw: function () {
            return rawValue;
        }
    };
}

runTest('Minimum potentiometer reading maps to minimum simulated temperature', function () {
    var sensor = temperatureInputModule.createTemperatureInput(
        createFakeAdapter(config.temperatureSimulation.rawMinimum),
        config
    );
    var reading = sensor.read();

    assert.strictEqual(reading.temperatureC, config.temperatureSimulation.minimumTemperatureC);
});

runTest('Maximum potentiometer reading maps to maximum simulated temperature', function () {
    var sensor = temperatureInputModule.createTemperatureInput(
        createFakeAdapter(config.temperatureSimulation.rawMaximum),
        config
    );
    var reading = sensor.read();

    assert.strictEqual(reading.temperatureC, config.temperatureSimulation.maximumTemperatureC);
});

runTest('Middle potentiometer reading maps to the middle of the temperature range', function () {
    var middleRawValue = Math.round(
        (config.temperatureSimulation.rawMinimum +
        config.temperatureSimulation.rawMaximum) / 2
    );
    var sensor = temperatureInputModule.createTemperatureInput(
        createFakeAdapter(middleRawValue),
        config
    );
    var reading = sensor.read();
    var expectedTemperature = (
        config.temperatureSimulation.minimumTemperatureC +
        config.temperatureSimulation.maximumTemperatureC
    ) / 2;

    assert.ok(Math.abs(reading.temperatureC - expectedTemperature) <= 0.1);
});

runTest('Simulation adapter accepts a temperature command and updates its raw value', function () {
    var adapter = simulationAdapterModule.createSimulationAdapter(config);
    var sensor = temperatureInputModule.createTemperatureInput(adapter, config);

    adapter.setTemperatureC(12);
    assert.ok(Math.abs(sensor.read().temperatureC - 12) <= 0.1);
});

runTest('Invalid simulated temperature is rejected', function () {
    var adapter = simulationAdapterModule.createSimulationAdapter(config);

    assert.throws(function () {
        adapter.setTemperatureC(100);
    });
});

runTest('Temperature alarm turns ON at the configured activation threshold', function () {
    assert.strictEqual(
        controllerLogic.getTemperatureAlarmState(
            false,
            config.thresholds.temperatureAlarmOnC,
            config.thresholds
        ),
        true
    );
});

runTest('Temperature alarm remains ON inside the hysteresis band', function () {
    assert.strictEqual(
        controllerLogic.getTemperatureAlarmState(
            true,
            7.7,
            config.thresholds
        ),
        true
    );
});

runTest('Temperature alarm turns OFF at the configured reset threshold', function () {
    assert.strictEqual(
        controllerLogic.getTemperatureAlarmState(
            true,
            config.thresholds.temperatureAlarmOffC,
            config.thresholds
        ),
        false
    );
});

runTest('Door alarm does not activate before the timeout', function () {
    assert.strictEqual(
        controllerLogic.isDoorAlarmDue(true, 1000, 1000 + config.thresholds.maximumDoorOpenTimeMs - 1,
            config.thresholds.maximumDoorOpenTimeMs),
        false
    );
});

runTest('Door alarm activates when the timeout is reached', function () {
    assert.strictEqual(
        controllerLogic.isDoorAlarmDue(true, 1000, 1000 + config.thresholds.maximumDoorOpenTimeMs,
            config.thresholds.maximumDoorOpenTimeMs),
        true
    );
});

runTest('Door alarm stays OFF while the door is closed', function () {
    assert.strictEqual(
        controllerLogic.isDoorAlarmDue(false, null, 100000, config.thresholds.maximumDoorOpenTimeMs),
        false
    );
});

runTest('Alarm brightness increases with temperature severity', function () {
    var lowBrightness = controllerLogic.calculateTemperatureAlarmBrightness(
        config.thresholds.temperatureAlarmOnC,
        config
    );
    var highBrightness = controllerLogic.calculateTemperatureAlarmBrightness(
        config.temperatureSimulation.maximumTemperatureC,
        config
    );

    assert.ok(highBrightness > lowBrightness);
    assert.strictEqual(highBrightness, config.indicators.maximumTemperatureAlarmBrightness);
});

console.log('\n' + passedTests + ' hardware-independent tests passed.');
