var mraa = require("mraa");
console.log(mraa.getVersion());

var doorPin = new mraa.Gpio(3);
doorPin.dir(mraa.DIR_IN);

var buzzerPin = new mraa.Gpio(6);
buzzerPin.dir(mraa.DIR_OUT);
buzzerPin.write(0);

var statusLedPin = new mraa.Gpio(9);
statusLedPin.dir(mraa.DIR_OUT);
statusLedPin.write(0);

setInterval(function() {
    var value = doorPin.read();
    if ()
}, 500);
