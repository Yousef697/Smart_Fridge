document.addEventListener("DOMContentLoaded", function () {
    const MIN_VAL = 1;
    const MAX_VAL = 50;
    const MAX_ATTEMPTS = 6;
    const accessButton = document.getElementById("accessButton");
    const resetButton = document.getElementById("resetButton");
    const accessStatus = document.getElementById("accessStatus");
    const iotControls = document.getElementById("iotControls");

    if (!accessButton || !resetButton || !accessStatus || !iotControls) {
        return;
    }

    let targetNumber;
    let validAttempts;
    let accessGranted;
    let accessTimer;

    function setStatus(message) {
        accessStatus.textContent = message;
    }

    function clearControls() {
        window.clearTimeout(accessTimer);
        iotControls.replaceChildren();
        iotControls.hidden = true;
    }

    function showControls() {
        const panel = document.createElement("fieldset");
        panel.className = "alarm-panel";

        const legend = document.createElement("legend");
        legend.textContent = "IoT Device Control";

        const image = document.createElement("img");
        image.src = "media/architecture.png";
        image.alt = "Smart Fridge IoT system";
        image.className = "img-fluid rounded device-image mb-3";

        const status = document.createElement("span");
        status.className = "small text-secondary d-block mb-2";
        status.setAttribute("role", "status");
        status.setAttribute("aria-live", "polite");
        status.textContent = "Device status: ON";
        
        const onButton = document.createElement("input");
        onButton.type = "submit";
        onButton.className = "btn btn-success me-2 mb-2";
        onButton.textContent = "ON";
        onButton.formAction = '/SysON';
        onButton.value = "ON";
        onButton.addEventListener("click", function () {
            status.textContent = "Device status: ON";
        });
        
        const offButton = document.createElement("input");
        offButton.type = "submit";
        offButton.className = "btn btn-danger mb-2";
        offButton.textContent = "OFF";
        offButton.formAction = '/SysOFF';
        offButton.value = "OFF";
        offButton.addEventListener("click", function () {
            status.textContent = "Device status: OFF";
        });

        panel.append(legend, image, status, onButton, offButton);
        iotControls.appendChild(panel);
        iotControls.hidden = false;
    }

    function resetGame() {
        window.clearTimeout(accessTimer);
        targetNumber = MIN_VAL + Math.floor(Math.random() * (MAX_VAL - MIN_VAL + 1));
        validAttempts = 0;
        accessGranted = false;
        accessButton.disabled = false;
        clearControls();
        setStatus("Enter the access code to continue.");
    }

    function requestAccess() {
        console.log("Target number (for testing):", targetNumber);
        if (accessGranted || validAttempts >= MAX_ATTEMPTS) {
            return;
        }

        const input = window.prompt(
            "Enter an integer from " + MIN_VAL + " to " + MAX_VAL +
            " (" + (MAX_ATTEMPTS - validAttempts) + " valid attempts remaining):"
        );

        if (input === null) {
            return;
        }

        const guess = Number(input.trim());
        if (!Number.isInteger(guess) || guess < MIN_VAL || guess > MAX_VAL) {
            setStatus("Enter a valid integer from " + MIN_VAL + " to " + MAX_VAL + ".");
            return;
        }

        validAttempts++;
        if (guess === targetNumber) {
            accessGranted = true;
            accessButton.disabled = true;
            setStatus("Access granted.");
            accessTimer = window.setTimeout(showControls, 1000);
            return;
        }

        if (validAttempts === MAX_ATTEMPTS) {
            accessButton.disabled = true;
            setStatus("Cannot Access the IoT Device!");
            return;
        }

        setStatus(
            (guess < targetNumber ? "Too low. " : "Too high.") +
            (MAX_ATTEMPTS - validAttempts) + " valid attempts remaining."
        );
    }

    accessButton.addEventListener("click", requestAccess);
    resetButton.addEventListener("click", resetGame);
    resetGame();
});