# Smart Fridge Galileo Hardware Prototype

This folder contains one Smart Fridge controller with two runtime modes:

- **Simulation mode:** runs on a normal development computer without MRAA or an Intel Galileo board.
- **Hardware mode:** runs on Intel Galileo Gen 2 and uses MRAA to read the physical potentiometer and control the three LEDs.

The potentiometer represents a simulated refrigerator temperature. It is not a real temperature sensor. Door state is entered through the terminal until a physical reed switch is available. The LEDs represent the system status, door status, and alarm/buzzer behavior.

## Files

```text
hardware/galileo/
├── adapters/
│   ├── mraa_adapter.js
│   └── simulation_adapter.js
├── tests/
│   └── logic-tests.js
├── config.js
├── door_command_input.js
├── indicators.js
├── main.js
├── smart_fridge_controller.js
└── temperature_input.js
```

## Centralized pin configuration

All physical pin assignments are in `config.js`:

- Potentiometer: AIO channel 0 (A0)
- Green system LED: D4
- Yellow door LED: D7
- Red alarm LED: D3 (PWM-capable)

If the lab wiring is different, update the assignments in `config.js` only. The alarm LED must remain connected to a Galileo Gen 2 PWM-capable pin. Supported PWM pins are listed in the same configuration file.

The analog scaling in this prototype assumes the Galileo analog input range and potentiometer supply are both 0–5 V. Verify the actual board configuration and the laboratory wiring before connecting power.

## Run on a development computer

From the Smart_Fridge project root:

```bash
node hardware/galileo/main.js --mode simulation
```

Available terminal commands:

```text
OPEN       Simulate opening the refrigerator door
CLOSE      Simulate closing the refrigerator door
TEMP 12    Set simulated temperature to 12 C
POT 614    Set simulated potentiometer ADC reading
STATUS     Display current system status
HELP       Display commands
EXIT       Stop the application
```

`TEMP` and `POT` are simulation-only commands. The simulation adapter converts these commands into a virtual ADC reading so the same temperature conversion and alarm logic can be tested without MRAA.

## Run on Intel Galileo Gen 2

1. Prepare and boot the board using the project-specific Galileo setup guide.
2. Confirm that Node.js and the MRAA JavaScript binding are available on the board.
3. Copy the `hardware/galileo` folder to the same relative location in the project on Galileo.
4. Wire the potentiometer to the analog input and the three LEDs through individual current-limiting resistors.
5. Verify the board's analog input voltage range and use a compatible potentiometer supply voltage.
6. Update `config.js` if the instructor's pin assignments are different.
7. Run:

```bash
node hardware/galileo/main.js --mode hardware
```

In hardware mode, the potentiometer is read from the configured AIO channel. The `OPEN` and `CLOSE` terminal commands still simulate the door because no physical reed switch is assumed to be available.

## Prototype behavior

- The Green LED indicates that the controller is running.
- The Yellow LED indicates that the simulated door is open.
- The Red LED blinks while an alarm is active. PWM brightness increases with the simulated temperature severity.
- A temperature alarm activates at or above 8.0 C and clears at or below 7.5 C (hysteresis).
- A door alarm activates after the door has remained open for 60 seconds.
- The startup self-test lights each indicator in sequence.

These thresholds are demonstration defaults in `config.js`; adjust them there when the project requirements are finalized.

## Run hardware-independent tests

```bash
node hardware/galileo/tests/logic-tests.js
```

The tests check temperature mapping, simulation input validation, temperature alarm hysteresis, door timeout logic, and alarm brightness calculations. They do not test physical wiring, MRAA, ADC accuracy, PWM output, or actual Galileo hardware.

## Important limitations

- No real temperature sensor is included yet. The potentiometer is only a temperature simulation control.
- No physical reed switch is included yet. Door state is entered using `OPEN` and `CLOSE` commands.
- The Red LED simulates the audible buzzer alarm. It does not produce sound.
- This controller is not connected to the existing web dashboard or Telegram service yet.
- Hardware mode must be verified on the actual Intel Galileo Gen 2 board. Simulation tests do not prove hardware compatibility.
- On Galileo Gen 2, MRAA documents that the PWM period is global across PWM channels. This prototype uses one PWM output and configures its period once during startup.
