'use strict';

/*
 * Terminal-based door input for the Smart Fridge prototype.
 * OPEN and CLOSE simulate the future magnetic reed switch.
 * TEMP and POT commands are available only in simulation mode.
 */

var readline = require('readline');

function createDoorCommandInput(hardwareAdapter, controller, mode, onExit) {
    var terminal = null;
    var isClosed = false;

    function printHelp() {
        console.log('\nAvailable commands:');
        console.log('  OPEN          Simulate opening the refrigerator door');
        console.log('  CLOSE         Simulate closing the refrigerator door');
        console.log('  STATUS        Display the current Smart Fridge status');

        if (mode === 'simulation') {
            console.log('  TEMP <value>  Set simulated temperature in degrees C');
            console.log('  POT <value>   Set simulated AIO raw value (0-1023)');
        } else {
            console.log('  Temperature is read from the physical potentiometer on Galileo.');
        }

        console.log('  HELP          Display this help message');
        console.log('  EXIT          Stop the application safely\n');
    }

    function handleLine(line) {
        var trimmedLine = String(line || '').trim();
        var parts = trimmedLine.split(/\s+/);
        var command = parts[0] ? parts[0].toUpperCase() : '';
        var value;

        try {
            if (command === 'OPEN') {
                controller.setDoorState(true);
            } else if (command === 'CLOSE') {
                controller.setDoorState(false);
            } else if (command === 'STATUS') {
                controller.printStatus();
            } else if (command === 'HELP' || command === '?') {
                printHelp();
            } else if (command === 'TEMP') {
                if (mode !== 'simulation') {
                    console.log('TEMP is available only in simulation mode. Turn the physical potentiometer instead.');
                } else if (parts.length !== 2) {
                    console.log('Usage: TEMP <temperatureC>');
                } else {
                    value = Number(parts[1]);
                    hardwareAdapter.setTemperatureC(value);
                    controller.refresh();
                    console.log('Simulated temperature set to ' + value + ' C.');
                }
            } else if (command === 'POT') {
                if (mode !== 'simulation') {
                    console.log('POT is available only in simulation mode. Use the physical potentiometer instead.');
                } else if (parts.length !== 2) {
                    console.log('Usage: POT <rawValue 0-1023>');
                } else {
                    value = Number(parts[1]);
                    hardwareAdapter.setTemperatureRaw(value);
                    controller.refresh();
                    console.log('Simulated potentiometer raw value set to ' + value + '.');
                }
            } else if (command === 'EXIT' || command === 'QUIT') {
                onExit();
            } else if (command !== '') {
                console.log('Unknown command. Type HELP to see the available commands.');
            }
        } catch (error) {
            console.log('[INPUT ERROR] ' + error.message);
        }

        if (terminal && !isClosed) {
            terminal.prompt();
        }
    }

    function start() {
        terminal = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });

        terminal.setPrompt('SmartFridge> ');
        terminal.on('line', handleLine);
        terminal.on('close', function () {
            if (!isClosed) {
                isClosed = true;
                onExit();
            }
        });

        printHelp();
        terminal.prompt();
    }

    function close() {
        if (isClosed) {
            return;
        }

        isClosed = true;

        if (terminal) {
            terminal.close();
        }
    }

    return {
        start: start,
        close: close
    };
}

module.exports = {
    createDoorCommandInput: createDoorCommandInput
};
