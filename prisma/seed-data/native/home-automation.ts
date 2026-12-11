// Native (on-site) build content for the HOME AUTOMATION & SECURITY
// catalogue: original firmware, guides, pinouts and power notes by RoboCraft.
// Source sites are credited as idea inspiration only.

import type { NativeContent } from "../native-content";

// ---------------------------------------------------------------------------
// RFID solenoid door lock

const RFID_LOCK_CODE = `// RFID door lock: an RC522 reads a card UID; an allowed card pulses a relay
// that powers a 12 V solenoid deadbolt. LCD + buzzer give feedback.
#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

const int SS_PIN = 10, RST_PIN = 9;
const int RELAY = 7;          // active-LOW; drives the solenoid supply
const int BUZZER = 8;

// Allowed card UIDs (print yours from the Serial Monitor first).
byte ALLOWED[][4] = { {0xDE, 0xAD, 0xBE, 0xEF} };
const int NUM_ALLOWED = sizeof(ALLOWED) / 4;

MFRC522 rfid(SS_PIN, RST_PIN);
LiquidCrystal_I2C lcd(0x27, 16, 2);

bool isAllowed(byte* uid) {
  for (int i = 0; i < NUM_ALLOWED; i++) {
    bool match = true;
    for (int b = 0; b < 4; b++) if (uid[b] != ALLOWED[i][b]) match = false;
    if (match) return true;
  }
  return false;
}

void unlock() {
  lcd.clear(); lcd.print("Access granted");
  tone(BUZZER, 2000, 120);
  digitalWrite(RELAY, LOW);      // energise solenoid
  delay(3000);                   // door open window
  digitalWrite(RELAY, HIGH);     // lock again
}

void deny() {
  lcd.clear(); lcd.print("Access denied");
  for (int i = 0; i < 3; i++) { tone(BUZZER, 400, 150); delay(200); }
}

void setup() {
  Serial.begin(115200);
  SPI.begin();
  rfid.PCD_Init();
  pinMode(RELAY, OUTPUT); pinMode(BUZZER, OUTPUT);
  digitalWrite(RELAY, HIGH);     // locked at boot
  lcd.init(); lcd.backlight();
  lcd.print("Scan your card");
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;
  Serial.print("UID:");
  for (byte i = 0; i < rfid.uid.size; i++) { Serial.print(' '); Serial.print(rfid.uid.uidByte[i], HEX); }
  Serial.println();

  if (isAllowed(rfid.uid.uidByte)) unlock(); else deny();
  delay(1500);
  lcd.clear(); lcd.print("Scan your card");
  rfid.PICC_HaltA();
}
`;

const RFID_LOCK_GUIDE = `## Overview
An RC522 reads the UID of any 13.56 MHz card or fob. If the UID is on the allowed list the Arduino pulses a relay that energises a 12 V solenoid deadbolt for a few seconds, then re-locks. An LCD and buzzer confirm each scan.

## 1. Wiring
Follow the pinout table for every connection.

1. **The RC522 is a 3.3 V part.** Power it from the Uno **3V3** pin, not 5V. Its logic pins tolerate the Uno's 5 V SPI outputs.
2. RC522 SPI: SDA/SS to D10, SCK to D13, MOSI to D11, MISO to D12, RST to D9.
3. Relay IN to D7, VCC to 5V. Wire the **12 V solenoid on the relay's NO/COM** with its own 12 V supply.
4. Buzzer to D8; LCD SDA to A4, SCL to A5.

## 2. Power check
1. The solenoid pulls a heavy current spike. Give it a dedicated 12 V supply, share only ground, and put a **flyback diode** across the solenoid (band to +12 V).
2. Confirm the relay clicks and the solenoid throws before trusting it on a door.

## 3. Upload code
1. Install the **MFRC522** and **LiquidCrystal_I2C** libraries.
2. Upload, open Serial at 115200, scan your card and copy its UID into \`ALLOWED\`.
3. Re-upload with your UID in place.

## 4. Calibration
1. Add more cards by extending the \`ALLOWED\` array.
2. Tune the 3000 ms unlock window to your door.

## Troubleshooting
- **No card ever reads:** RC522 on 5 V (it must be 3.3 V), or an SPI pin is wrong.
- **Solenoid buzzes but will not throw:** supply too weak; a 12 V solenoid can need over 1 A inrush.
- **Relay logic inverted:** your board is active-HIGH; flip the \`LOW\`/\`HIGH\`.
`;

const RFID_LOCK: NativeContent = {
  inputVoltage: "5 V (USB) for the Uno/relay logic; RC522 at 3.3 V; 12 V for the solenoid",
  logicLevel: "LOGIC_5V",
  powerSource: "USB or 5 V for logic; a dedicated 12 V supply for the solenoid, grounds joined",
  safetyWarnings: [
    "Power the RC522 from 3V3. 5 V can damage it.",
    "Put a flyback diode across the solenoid; its collapse spike will otherwise wreck the relay and the Arduino.",
    "Give the 12 V solenoid its own supply with enough current for the inrush; share only the ground.",
    "A door lock is a safety item. Never make this the only exit lock, and keep a mechanical override.",
  ],
  codeSnippet: RFID_LOCK_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["MFRC522", "LiquidCrystal_I2C"],
  markdownGuide: RFID_LOCK_GUIDE,
  pinoutTable: [
    { module: "RC522", pin: "SDA / SCK", targetPin: "D10 / D13", notes: "SPI" },
    { module: "RC522", pin: "MOSI / MISO", targetPin: "D11 / D12" },
    { module: "RC522", pin: "RST / VCC", targetPin: "D9 / 3V3", notes: "3.3 V only" },
    { module: "Relay", pin: "IN", targetPin: "D7", notes: "Active-LOW; solenoid on NO/COM" },
    { module: "Solenoid", pin: "12 V", targetPin: "Own 12 V supply", notes: "Flyback diode across it" },
    { module: "Buzzer", pin: "+", targetPin: "D8" },
    { module: "LCD 16x2 I2C", pin: "SDA / SCL", targetPin: "A4 / A5", notes: "0x27" },
  ],
};

// ---------------------------------------------------------------------------
// Bluetooth smart-home relay

const BT_RELAY_CODE = `// Bluetooth appliance switch: an HC-05 relays single-char commands to a relay.
#include <SoftwareSerial.h>

SoftwareSerial bt(10, 11);     // RX from HC-05 TX (D10); TX to HC-05 RX via divider (D11)
const int RELAY = 7;           // active-LOW relay module

void setRelay(bool on) { digitalWrite(RELAY, on ? LOW : HIGH); }

void setup() {
  pinMode(RELAY, OUTPUT);
  setRelay(false);
  bt.begin(9600);
  Serial.begin(9600);
}

void loop() {
  if (!bt.available()) return;
  char c = bt.read();
  if (c == '1') { setRelay(true);  bt.println("ON"); }
  if (c == '0') { setRelay(false); bt.println("OFF"); }
}
`;

const BT_RELAY_GUIDE = `## Overview
Pair your phone with an HC-05 and send "1" or "0" from any Bluetooth serial app to switch a relay on or off. Use it to control a **low-voltage DC** desk lamp or fan. The relay echoes its new state back so the app can show it.

## 1. Wiring
Follow the pinout table for every connection.

1. **Level-shift HC-05 RX:** the module's RX is 3.3 V. Drive D11 to HC-05 RX through a divider (1 kO series + 2 kO to GND). HC-05 TX goes straight to D10.
2. HC-05 VCC to 5V, GND to GND.
3. Relay IN to D7, VCC to 5V, GND to GND. Put your DC load on the relay's NO/COM with its own supply.

## 2. Power check
1. Confirm 5 V on the HC-05 and that the relay clicks when you send "1".
2. Use a separate supply for the switched load; share only ground.

## 3. Upload code
1. **Disconnect D10/D11 while uploading**, then reconnect.
2. Upload at 9600 baud (HC-05 default), pair (PIN 1234/0000) and connect from the app.

## 4. Calibration
1. Map your app's buttons to send "1" and "0".
2. If the relay is inverted, swap the \`LOW\`/\`HIGH\`.

## Troubleshooting
- **Pairs but nothing switches:** the app sends different characters; watch the USB Serial Monitor.
- **Relay chatters:** weak 5 V; steady it with a capacitor.

## A note on mains
This project is written for low-voltage DC loads. Switching 110/230 V mains needs a properly rated, enclosed relay module and should only be done by someone trained in mains wiring. Do not wire mains on a breadboard.
`;

const BT_RELAY: NativeContent = {
  inputVoltage: "5 V (USB); switched load on its own supply",
  logicLevel: "LOGIC_5V",
  powerSource: "USB or 5 V adapter for the logic; a separate supply for the switched DC load",
  safetyWarnings: [
    "Drop the HC-05 RX pin to 3.3 V with a divider.",
    "This guide is for low-voltage DC loads only. Mains switching requires a rated, enclosed relay and a trained person.",
    "Never wire mains voltage on a breadboard or with exposed contacts.",
    "Disconnect the HC-05 serial pins while uploading.",
  ],
  codeSnippet: BT_RELAY_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["SoftwareSerial (bundled)"],
  markdownGuide: BT_RELAY_GUIDE,
  pinoutTable: [
    { module: "HC-05", pin: "TX / RX", targetPin: "D10 / D11 via divider", notes: "RX is 3.3 V" },
    { module: "HC-05", pin: "VCC / GND", targetPin: "5V / GND" },
    { module: "Relay", pin: "IN", targetPin: "D7", notes: "Active-LOW" },
    { module: "Relay", pin: "VCC / GND", targetPin: "5V / GND" },
  ],
};

// ---------------------------------------------------------------------------
// PIR security alarm

const PIR_ALARM_CODE = `// PIR intrusion alarm: HC-SR501 triggers a siren and flashing LED,
// with a short arming delay so you can leave the room.
const int PIR = 2, BUZZER = 8, LED = 13;
const unsigned long ARM_DELAY = 10000;   // 10 s to leave before it arms
const unsigned long SIREN_MS  = 5000;    // how long the siren stays on

void setup() {
  pinMode(PIR, INPUT);
  pinMode(BUZZER, OUTPUT); pinMode(LED, OUTPUT);
  Serial.begin(115200);
  Serial.println("Arming...");
  delay(ARM_DELAY);                       // PIR also needs ~30-60 s to settle
  Serial.println("Armed");
}

void loop() {
  if (digitalRead(PIR) == HIGH) {
    Serial.println("MOTION!");
    unsigned long start = millis();
    while (millis() - start < SIREN_MS) {
      digitalWrite(LED, HIGH); tone(BUZZER, 1200); delay(150);
      digitalWrite(LED, LOW);  noTone(BUZZER);     delay(150);
    }
  }
}
`;

const PIR_ALARM_GUIDE = `## Overview
An HC-SR501 PIR sensor detects the body heat of someone moving. When it fires, the Arduino sounds a piezo siren and flashes an LED for a few seconds. A short arming delay lets you leave the room first.

## 1. Wiring
Follow the pinout table for every connection.

1. PIR: OUT to D2, VCC to 5V (the HC-SR501 regulates to 3.3 V internally), GND to GND.
2. Buzzer to D8. LED to D13 through a 220 O resistor.

## 2. Power check
1. The HC-SR501 needs a settling time of 30 to 60 seconds after power-up before it reads reliably.
2. Confirm D2 goes HIGH when you wave a hand, LOW when still (add a Serial print).

## 3. Upload code
1. No external libraries. Select your board and upload.
2. Leave the room during the arming delay.

## 4. Calibration (the two orange trimmers)
1. **Sensitivity (Sx):** range, roughly 3 to 7 m. Start mid-way.
2. **Time (Tx):** how long OUT stays HIGH after motion. Turn it fully down for a snappy alarm.
3. Set the jumper to **retriggering (H)** so continuous motion holds the output.

## Troubleshooting
- **Fires constantly:** still settling, sensitivity too high, or it faces a heat source / sunlit window.
- **Never fires:** jumper on non-retrigger with the time trimmer too high, or OUT on the wrong pin.
- **Weak siren:** an active buzzer ignores \`tone()\`; use a passive piezo for the siren effect, or just \`digitalWrite\` an active one.
`;

const PIR_ALARM: NativeContent = {
  inputVoltage: "5 V (USB or 5 V adapter)",
  logicLevel: "LOGIC_5V",
  powerSource: "USB from a computer or a 5 V phone charger",
  safetyWarnings: [
    "Give the PIR 30-60 s to settle after power-up before trusting it.",
    "Add a 220 O series resistor for the LED.",
    "Keep the PIR away from windows, vents and heaters, which cause false alarms.",
  ],
  codeSnippet: PIR_ALARM_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: [],
  markdownGuide: PIR_ALARM_GUIDE,
  pinoutTable: [
    { module: "HC-SR501 PIR", pin: "OUT", targetPin: "D2" },
    { module: "HC-SR501 PIR", pin: "VCC / GND", targetPin: "5V / GND" },
    { module: "Buzzer", pin: "+", targetPin: "D8" },
    { module: "LED", pin: "+", targetPin: "D13", notes: "220 O series" },
  ],
};

// ---------------------------------------------------------------------------
// Wi-Fi smart plug

const PLUG_CODE = `// ESP8266 Wi-Fi relay with a web toggle, a manual button and saved state.
#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <EEPROM.h>

const char* SSID = "YOUR_WIFI";
const char* PASS = "YOUR_PASSWORD";

const int RELAY = D1;          // GPIO5 (safe at boot)
const int BUTTON = D2;         // GPIO4, to GND, INPUT_PULLUP

ESP8266WebServer server(80);
bool state = false;

void applyState() { digitalWrite(RELAY, state ? LOW : HIGH); }  // active-LOW
void saveState()  { EEPROM.write(0, state ? 1 : 0); EEPROM.commit(); }

void handleRoot() {
  String html = "<meta name=viewport content='width=device-width'>"
                "<h2>RoboCraft Smart Plug</h2><p>Load is <b>";
  html += state ? "ON" : "OFF";
  html += "</b></p><p><a href='/on'>Turn ON</a> | <a href='/off'>Turn OFF</a></p>";
  server.send(200, "text/html", html);
}

void setup() {
  pinMode(RELAY, OUTPUT); pinMode(BUTTON, INPUT_PULLUP);
  EEPROM.begin(4);
  state = EEPROM.read(0) == 1;
  applyState();

  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) delay(400);
  Serial.begin(115200);
  Serial.print("Plug at http://"); Serial.println(WiFi.localIP());

  server.on("/", handleRoot);
  server.on("/on",  [](){ state = true;  applyState(); saveState(); handleRoot(); });
  server.on("/off", [](){ state = false; applyState(); saveState(); handleRoot(); });
  server.begin();
}

void loop() {
  server.handleClient();
  static bool last = HIGH;
  bool b = digitalRead(BUTTON);
  if (last == HIGH && b == LOW) { state = !state; applyState(); saveState(); delay(50); }
  last = b;
}
`;

const PLUG_GUIDE = `## Overview
A relay you can toggle two ways: from a web page on your network, or with a physical push button. The state is saved to EEPROM, so after a power cut the load comes back the way you left it. Written for a **low-voltage DC** load.

## 1. Wiring
Follow the pinout table for every connection.

1. Relay IN to **D1 (GPIO5)** - a pin that is safe LOW/HIGH at boot. Avoid GPIO0/2/15 for the relay.
2. Button between **D2 (GPIO4)** and GND (uses the internal pull-up).
3. Relay VCC to the NodeMCU VU/5V, GND to GND. Load on NO/COM with its own supply.

## 2. Power check
1. Confirm the relay clicks from both the web links and the button.
2. Give the switched load its own supply; share only ground.

## 3. Upload code
1. Install the **esp8266** board package; select NodeMCU 1.0.
2. Set Wi-Fi, upload, and open the printed IP.

## 4. Calibration
1. If the relay is on when it should be off, your board is active-HIGH; flip \`applyState\`.
2. Set a static IP or mDNS name so you can find the plug easily.

## Troubleshooting
- **Relay clicks on every reset:** the IN pin is a strapping pin; move it to D1.
- **State not remembered:** \`EEPROM.begin\`/\`commit\` missing.

## A note on mains
Only low-voltage DC loads here. A real mains smart plug needs a rated, enclosed relay or an off-the-shelf module, and mains wiring by a trained person.
`;

const PLUG: NativeContent = {
  inputVoltage: "5 V (USB); switched load on its own supply",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB or 5 V adapter for the ESP8266/relay; a separate supply for the DC load",
  safetyWarnings: [
    "Low-voltage DC loads only. Mains switching requires a rated, enclosed module and a trained person.",
    "Keep the relay IN off strapping pins (GPIO0/2/15); use D1 (GPIO5).",
    "Never wire mains on a breadboard.",
    "Give the switched load its own supply with a common ground.",
  ],
  codeSnippet: PLUG_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["esp8266 board package (ESP8266WebServer, EEPROM bundled)"],
  markdownGuide: PLUG_GUIDE,
  pinoutTable: [
    { module: "Relay", pin: "IN", targetPin: "D1 (GPIO5)", notes: "Active-LOW; safe at boot" },
    { module: "Relay", pin: "VCC / GND", targetPin: "VU (5V) / GND" },
    { module: "Button", pin: "One side", targetPin: "D2 (GPIO4)", notes: "INPUT_PULLUP" },
    { module: "Button", pin: "Other side", targetPin: "GND" },
  ],
};

// ---------------------------------------------------------------------------
// Light-sensing automated blinds

const BLINDS_CODE = `// Light-sensing blinds: a 28BYJ-48 via ULN2003 opens at dawn, closes at dusk.
// An LDR gives the light level; state is kept so it moves only on a change.
#include <Stepper.h>

const int STEPS_PER_REV = 2048;    // 28BYJ-48 in full-step mode
// ULN2003 IN1..IN4 to GPIO; the odd 1-3-2-4 order is required by the library.
Stepper blinds(STEPS_PER_REV, 19, 5, 18, 17);

const int LDR_PIN = 34;            // ADC1
const int OPEN_RAW = 2500;         // brighter than this -> daytime -> open
const int CLOSE_RAW = 1200;        // darker than this -> night -> close
const int TRAVEL = STEPS_PER_REV;  // ~one turn of the rod; set to your blind

bool isOpen = false;

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  blinds.setSpeed(10);             // RPM; the 28BYJ-48 is slow
}

void loop() {
  int light = analogRead(LDR_PIN);
  Serial.println(light);

  if (light > OPEN_RAW && !isOpen) {
    blinds.step(TRAVEL);           // open
    isOpen = true;
  } else if (light < CLOSE_RAW && isOpen) {
    blinds.step(-TRAVEL);          // close
    isOpen = false;
  }
  delay(2000);                     // sample slowly; sunrise is gradual
}
`;

const BLINDS_GUIDE = `## Overview
An LDR watches the ambient light. When it brightens past the "dawn" threshold the ESP32 runs a 28BYJ-48 geared stepper to open the blinds; when it darkens past the "dusk" threshold it closes them. A remembered open/closed state and two separate thresholds (hysteresis) stop it from twitching at every passing cloud.

## 1. Wiring
Follow the pinout table for every connection.

1. ULN2003 driver board: IN1-IN4 to GPIO19, GPIO5, GPIO18, GPIO17. Plug the 28BYJ-48's white connector into the board.
2. Power the ULN2003 from **5 V (VIN)**, not 3V3: the motor needs 5 V. Share ground with the ESP32.
3. LDR divider: 3V3 -> LDR -> GPIO34 -> 10 kO -> GND.

## 2. Power check
1. The 28BYJ-48 draws a few hundred mA; a USB 5 V source is fine, but do not run the motor from the 3V3 pin.
2. Confirm the motor turns smoothly in both directions with a quick test.

## 3. Upload code
1. The **Stepper** library ships with the IDE. Select ESP32 Dev Module.
2. Note the **1-3-2-4** pin order in the \`Stepper\` constructor; it is required for this motor.
3. Upload and watch the LDR value on Serial.

## 4. Calibration
1. Cover and uncover the LDR to read the light span, then set \`OPEN_RAW\`/\`CLOSE_RAW\` with a gap between them.
2. Set \`TRAVEL\` to the steps that fully open your blind (measure by trial).
3. If it opens when it should close, negate the \`step()\` signs.

## Troubleshooting
- **Motor vibrates, no rotation:** wrong IN pin order; keep 1-3-2-4.
- **Moves every few seconds:** thresholds too close; widen the gap.
- **Weak or stalling:** powered from 3V3 instead of 5 V.
`;

const BLINDS: NativeContent = {
  inputVoltage: "5 V (USB); the 28BYJ-48 runs from 5 V via the ULN2003",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB or 5 V adapter; motor powered from 5 V (VIN) through the ULN2003",
  safetyWarnings: [
    "Power the ULN2003/28BYJ-48 from 5 V, never the 3V3 pin.",
    "The LDR needs its fixed 10 kO divider resistor, or GPIO34 floats.",
    "Keep fingers and cords clear of the blind mechanism while it moves.",
  ],
  codeSnippet: BLINDS_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Stepper (bundled)"],
  markdownGuide: BLINDS_GUIDE,
  pinoutTable: [
    { module: "ULN2003", pin: "IN1 / IN2", targetPin: "GPIO19 / GPIO5", notes: "1-3-2-4 order in code" },
    { module: "ULN2003", pin: "IN3 / IN4", targetPin: "GPIO18 / GPIO17" },
    { module: "ULN2003", pin: "+ / -", targetPin: "5V (VIN) / GND" },
    { module: "LDR", pin: "Divider tap", targetPin: "GPIO34", notes: "3V3-LDR-GPIO34-10kO-GND" },
  ],
};

// ---------------------------------------------------------------------------
// WS2812B desk lamp

const LAMP_CODE = `// WS2812B desk lamp: a web color picker sets the colour, a pot sets brightness.
#include <WiFi.h>
#include <WebServer.h>
#include <Adafruit_NeoPixel.h>

const char* SSID = "YOUR_WIFI";
const char* PASS = "YOUR_PASSWORD";

const int LED_PIN = 13, NUM_LEDS = 16, POT_PIN = 34;
Adafruit_NeoPixel strip(NUM_LEDS, LED_PIN, NEO_GRB + NEO_KHZ800);
WebServer server(80);
uint8_t r = 255, g = 140, b = 40;        // warm default

void render() {
  int bright = map(analogRead(POT_PIN), 0, 4095, 0, 255);
  strip.setBrightness(bright);
  for (int i = 0; i < NUM_LEDS; i++) strip.setPixelColor(i, r, g, b);
  strip.show();
}

void handleRoot() {
  server.send(200, "text/html",
    "<meta name=viewport content='width=device-width'>"
    "<h2>RoboCraft Lamp</h2>"
    "<input type=color value='#ff8c28' onchange=\\"location='/set?c='+this.value.substring(1)\\">"
    "<p>Turn the knob for brightness.</p>");
}

void handleSet() {
  String c = server.arg("c");            // RRGGBB hex
  if (c.length() == 6) {
    long v = strtol(c.c_str(), NULL, 16);
    r = v >> 16; g = (v >> 8) & 0xFF; b = v & 0xFF;
  }
  render();
  handleRoot();
}

void setup() {
  strip.begin(); strip.show();
  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) delay(400);
  Serial.begin(115200);
  Serial.print("Lamp at http://"); Serial.println(WiFi.localIP());
  server.on("/", handleRoot);
  server.on("/set", handleSet);
  server.begin();
  render();
}

void loop() {
  server.handleClient();
  static int last = -1;
  int pot = analogRead(POT_PIN) / 64;     // coarse, so it only redraws on a real change
  if (pot != last) { render(); last = pot; }
}
`;

const LAMP_GUIDE = `## Overview
A ring or strip of WS2812B (NeoPixel) LEDs as a mood lamp. Pick any colour from a web page on your network, and turn a potentiometer to set the brightness. The ESP32 serves the page and drives the LEDs.

## 1. Wiring
Follow the pinout table for every connection.

1. WS2812B DIN to **GPIO13** through a **330-470 O** resistor (protects the first pixel).
2. LED +5V and GND to a 5 V supply sized for your strip (about 60 mA per LED at full white). Share ground with the ESP32.
3. Put a **1000 uF** capacitor across the LED +5V and GND near the strip.
4. Potentiometer: ends to 3V3 and GND, wiper to GPIO34.

## 2. Power check
1. Size the 5 V supply: 16 LEDs can pull ~1 A at full white. Do not power a long strip from the ESP32.
2. The WS2812B expects a 5 V data line; a 3.3 V signal usually works for a short lead, but for a long strip add a level shifter (74AHCT125).

## 3. Upload code
1. Install **Adafruit NeoPixel**. Select ESP32 Dev Module.
2. Set \`NUM_LEDS\` to your strip, set Wi-Fi, upload, open the printed IP.

## 4. Calibration
1. Adjust \`NUM_LEDS\` and the default colour.
2. If colours are wrong (red/green swapped), change \`NEO_GRB\` to \`NEO_RGB\`.

## Troubleshooting
- **First LED is a different colour:** add the 330 O data resistor and the capacitor.
- **Flicker or random colours on a long strip:** add a level shifter and a stronger 5 V supply.
- **Nothing lights:** check the DIN arrow direction on the strip; data flows one way.
`;

const LAMP: NativeContent = {
  inputVoltage: "5 V for the LEDs (sized to the strip); ESP32 over USB",
  logicLevel: "LOGIC_3V3",
  powerSource: "A 5 V supply rated for the strip (about 60 mA per LED); ESP32 from USB, grounds joined",
  safetyWarnings: [
    "Size the 5 V supply to the strip; a long strip can pull several amps. Do not power it from the ESP32.",
    "Add a 330-470 O resistor in series with the data line and a 1000 uF capacitor across the 5 V near the strip.",
    "For long strips use a 5 V level shifter on the data line.",
    "Join the LED supply ground and the ESP32 ground.",
  ],
  codeSnippet: LAMP_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Adafruit NeoPixel"],
  markdownGuide: LAMP_GUIDE,
  pinoutTable: [
    { module: "WS2812B", pin: "DIN", targetPin: "GPIO13", notes: "330-470 O series resistor" },
    { module: "WS2812B", pin: "+5V / GND", targetPin: "5 V supply / common GND", notes: "1000 uF cap" },
    { module: "Potentiometer", pin: "Wiper", targetPin: "GPIO34" },
    { module: "Potentiometer", pin: "Ends", targetPin: "3V3 / GND" },
  ],
};

// ---------------------------------------------------------------------------
// RFID attendance terminal

const ATTEND_CODE = `// RFID attendance: scan a tag, show it on an OLED, beep, POST to a webhook.
#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const char* SSID = "YOUR_WIFI";
const char* PASS = "YOUR_PASSWORD";
// A Google Apps Script web app or any endpoint that accepts ?uid=...
const char* LOG_URL = "https://script.google.com/macros/s/XXXX/exec";

const int SS_PIN = 5, RST_PIN = 22, BUZZER = 4;
MFRC522 rfid(SS_PIN, RST_PIN);
Adafruit_SSD1306 oled(128, 64, &Wire, -1);

String uidStr() {
  String s;
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) s += '0';
    s += String(rfid.uid.uidByte[i], HEX);
  }
  s.toUpperCase();
  return s;
}

void logUid(const String& uid) {
  if (WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  http.begin(String(LOG_URL) + "?uid=" + uid);
  int code = http.GET();
  http.end();
  Serial.printf("logged %s -> %d\\n", uid.c_str(), code);
}

void show(const String& line1, const String& line2) {
  oled.clearDisplay(); oled.setTextColor(SSD1306_WHITE);
  oled.setTextSize(1); oled.setCursor(0, 0);  oled.println(line1);
  oled.setTextSize(2); oled.setCursor(0, 24); oled.println(line2);
  oled.display();
}

void setup() {
  Serial.begin(115200);
  pinMode(BUZZER, OUTPUT);
  SPI.begin(18, 19, 23, SS_PIN);   // SCK, MISO, MOSI, SS
  rfid.PCD_Init();
  Wire.begin(21, 15);              // SDA 21, SCL 15 (RC522 RST already uses 22)
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) delay(400);
  show("RoboCraft", "Scan tag");
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;
  String uid = uidStr();
  tone(BUZZER, 2000, 120);
  show("Checked in", uid);
  logUid(uid);
  delay(1500);
  show("RoboCraft", "Scan tag");
  rfid.PICC_HaltA();
}
`;

const ATTEND_GUIDE = `## Overview
A classroom check-in terminal. Each student taps an RFID tag; the ESP32 reads the UID, shows it on an OLED with a confirmation beep, and logs it with a timestamp to a web endpoint (a free Google Apps Script writing to a Sheet works well).

## 1. Wiring
Follow the pinout table for every connection.

1. **RC522 is 3.3 V.** Power it from the ESP32 3V3 pin.
2. RC522 SPI on the ESP32 default bus: SCK GPIO18, MISO GPIO19, MOSI GPIO23, SS GPIO5, RST GPIO22.
3. OLED on I2C: SDA GPIO21, SCL **GPIO15** (kept off the RC522 RST pin). Buzzer to GPIO4.

## 2. Power check
1. Both the RC522 and OLED are 3.3 V parts; the ESP32 3V3 pin powers them fine.
2. Confirm the OLED shows "Scan tag" and the RC522 reads a UID on Serial before wiring the logger.

## 3. Upload code
1. Install **MFRC522**, **Adafruit SSD1306**, **Adafruit GFX**.
2. Create a Google Apps Script web app that appends \`uid\` and a timestamp to a Sheet; paste its \`/exec\` URL into \`LOG_URL\`.
3. Set Wi-Fi, upload, and tap a tag.

## 4. Calibration
1. Build a UID-to-name map in your script so the sheet shows names, not raw UIDs.
2. Add a short "already scanned" guard to avoid double entries.

## Troubleshooting
- **OLED or RC522 dead together:** an SPI/I2C pin clash. Keep SCL on GPIO15 as wired here.
- **Logs fail (code -1 / 302):** the Apps Script URL or its sharing settings are wrong; it must be deployed as "anyone".
- **No UID read:** RC522 on 5 V instead of 3.3 V.
`;

const ATTEND: NativeContent = {
  inputVoltage: "5 V USB; RC522 and OLED at 3.3 V",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB from a computer or a 5 V adapter",
  safetyWarnings: [
    "Power the RC522 from 3V3, not 5 V.",
    "Keep student UID data private; do not expose the logging endpoint publicly without a secret token.",
    "Keep Wi-Fi credentials out of shared code.",
  ],
  codeSnippet: ATTEND_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["MFRC522", "Adafruit SSD1306", "Adafruit GFX"],
  markdownGuide: ATTEND_GUIDE,
  pinoutTable: [
    { module: "RC522", pin: "SCK / MISO / MOSI", targetPin: "GPIO18 / GPIO19 / GPIO23", notes: "SPI" },
    { module: "RC522", pin: "SS / RST / VCC", targetPin: "GPIO5 / GPIO22 / 3V3", notes: "3.3 V only" },
    { module: "OLED", pin: "SDA / SCL", targetPin: "GPIO21 / GPIO15", notes: "0x3C" },
    { module: "Buzzer", pin: "+", targetPin: "GPIO4" },
  ],
};

// ---------------------------------------------------------------------------
// PIR soft-fade nightlight

const NIGHTLIGHT_CODE = `// Motion nightlight: fade a warm WS2812B strip in when a dark room sees motion,
// then fade out after a timeout. Arduino Nano.
#include <Adafruit_NeoPixel.h>

const int PIR = 2, LED_PIN = 6, LDR = A0, NUM_LEDS = 12;
const int DARK_BELOW = 350;        // only light up when darker than this
const unsigned long HOLD_MS = 20000;

Adafruit_NeoPixel strip(NUM_LEDS, LED_PIN, NEO_GRB + NEO_KHZ800);
unsigned long litUntil = 0;
int level = 0;                     // current brightness 0-180

void fillWarm(int bright) {
  strip.setBrightness(bright);
  for (int i = 0; i < NUM_LEDS; i++) strip.setPixelColor(i, 255, 140, 40);
  strip.show();
}

void setup() {
  pinMode(PIR, INPUT);
  strip.begin(); strip.show();
}

void loop() {
  bool dark = analogRead(LDR) < DARK_BELOW;
  if (dark && digitalRead(PIR) == HIGH) litUntil = millis() + HOLD_MS;

  int target = (millis() < litUntil) ? 180 : 0;
  if (level < target) level += 4;        // fade in
  else if (level > target) level -= 3;   // fade out (slower)
  level = constrain(level, 0, 180);
  fillWarm(level);
  delay(15);
}
`;

const NIGHTLIGHT_GUIDE = `## Overview
A gentle under-bed or hallway light. It only reacts when the room is dark (an LDR gates it), and when the PIR sees movement it fades a warm WS2812B strip up smoothly, holds for a while, then fades back down. No harsh switch-on in the night.

## 1. Wiring
Follow the pinout table for every connection.

1. WS2812B DIN to **D6** through a 330-470 O resistor; +5V and GND to a 5 V supply, ground shared with the Nano.
2. Put a 1000 uF capacitor across the strip's 5 V near the first pixel.
3. PIR OUT to D2, VCC to 5V, GND to GND.
4. LDR divider: 5V -> LDR -> A0 -> 10 kO -> GND.

## 2. Power check
1. Size the 5 V supply to the strip (about 60 mA per LED at full warm white).
2. Give the PIR its settling time after power-up.

## 3. Upload code
1. Install **Adafruit NeoPixel**. Select Arduino Nano (Old Bootloader if needed).
2. Set \`NUM_LEDS\` and upload.

## 4. Calibration
1. Cover the LDR and read the value; set \`DARK_BELOW\` just under the room's lights-off level.
2. Tune \`HOLD_MS\` and the fade step sizes (bigger = faster).

## Troubleshooting
- **Lights in daylight:** \`DARK_BELOW\` too high, or the LDR faces the strip (feedback).
- **Abrupt on/off:** fade steps too large.
- **First pixel wrong colour:** add the data resistor and capacitor.
`;

const NIGHTLIGHT: NativeContent = {
  inputVoltage: "5 V sized to the strip; Nano over USB or the same 5 V",
  logicLevel: "LOGIC_5V",
  powerSource: "A 5 V supply rated for the strip; grounds joined with the Nano",
  safetyWarnings: [
    "Size the 5 V supply to the LED count; do not draw a long strip through the Nano.",
    "Add a 330-470 O data resistor and a 1000 uF capacitor at the strip.",
    "The LDR needs its 10 kO divider resistor.",
    "Keep the LDR shielded from the strip's own light or it will oscillate.",
  ],
  codeSnippet: NIGHTLIGHT_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Adafruit NeoPixel"],
  markdownGuide: NIGHTLIGHT_GUIDE,
  pinoutTable: [
    { module: "WS2812B", pin: "DIN", targetPin: "D6", notes: "330-470 O series" },
    { module: "WS2812B", pin: "+5V / GND", targetPin: "5 V supply / common GND", notes: "1000 uF cap" },
    { module: "HC-SR501 PIR", pin: "OUT", targetPin: "D2" },
    { module: "LDR", pin: "Divider tap", targetPin: "A0", notes: "5V-LDR-A0-10kO-GND" },
  ],
};

// ---------------------------------------------------------------------------
// Servo pet feeder

const FEEDER_CODE = `// Pet feeder: an MG996R turns an auger/gate to drop a portion, on a schedule
// (NTP) or a manual button. ESP8266, OLED status. Servo on its own 5 V supply!
#include <ESP8266WiFi.h>
#include <time.h>
#include <Servo.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const char* SSID = "YOUR_WIFI";
const char* PASS = "YOUR_PASSWORD";

const int SERVO_PIN = D5;      // GPIO14
const int BUTTON = D6;         // GPIO12 to GND
Servo auger;
Adafruit_SSD1306 oled(128, 64, &Wire, -1);

int feedHours[] = {8, 18};     // feed at 08:00 and 18:00
const int NUM_FEEDS = 2;
int lastFedHour = -1;

void dispense() {
  oled.clearDisplay(); oled.setCursor(0, 24); oled.setTextSize(2);
  oled.print("Feeding"); oled.display();
  auger.write(120); delay(700);     // open the gate
  auger.write(0);   delay(500);     // close
}

void status(const struct tm* t) {
  oled.clearDisplay(); oled.setTextColor(SSD1306_WHITE);
  oled.setTextSize(2); oled.setCursor(0, 0);
  char buf[6]; strftime(buf, sizeof(buf), "%H:%M", t);
  oled.println(buf);
  oled.setTextSize(1); oled.setCursor(0, 40);
  oled.print("Next feeds: 08 & 18");
  oled.display();
}

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);
  auger.attach(SERVO_PIN); auger.write(0);
  Wire.begin(D2, D1);
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) delay(400);
  configTime(5 * 3600, 0, "pool.ntp.org");   // PKT = UTC+5
}

void loop() {
  time_t now = time(nullptr);
  struct tm* t = localtime(&now);
  status(t);

  for (int i = 0; i < NUM_FEEDS; i++) {
    if (t->tm_hour == feedHours[i] && t->tm_min == 0 && lastFedHour != t->tm_hour) {
      dispense(); lastFedHour = t->tm_hour;
    }
  }
  if (digitalRead(BUTTON) == LOW) { dispense(); delay(300); }
  delay(1000);
}
`;

const FEEDER_GUIDE = `## Overview
A high-torque MG996R turns an auger or a gate to drop a measured portion of food. The ESP8266 syncs the time over NTP and feeds on a schedule (here 08:00 and 18:00), and a button dispenses a portion on demand. An OLED shows the clock and the next feed times.

## 1. Wiring
Follow the pinout table for every connection.

1. MG996R signal to **D5 (GPIO14)**. **Power the servo from its own 5 V 2 A supply**, never the NodeMCU: an MG996R can pull over 1 A. Join the grounds.
2. Button between **D6 (GPIO12)** and GND.
3. OLED: SDA to D2 (GPIO4), SCL to D1 (GPIO5).

## 2. Power check
1. Add a 1000 uF capacitor across the servo 5 V. If the ESP8266 reboots when the servo moves, the supplies are not separated.
2. Confirm the OLED shows a synced time (not 00:00) before trusting the schedule.

## 3. Upload code
1. Install **Adafruit SSD1306**, **Adafruit GFX**; **Servo** and **time.h** are bundled.
2. Set Wi-Fi and your feed hours and timezone offset, then upload.

## 4. Calibration
1. Set the servo open angle and dwell (\`write(120)\`, \`delay(700)\`) to drop the portion size you want.
2. Edit \`feedHours\`/\`NUM_FEEDS\` for your schedule.

## Troubleshooting
- **Feeds many times at the top of the hour:** that is why \`lastFedHour\` is tracked; keep it.
- **ESP reboots on each feed:** the servo is sharing the ESP supply; give it its own 5 V.
- **Clock stuck at 00:00:** NTP has not synced; check Wi-Fi and \`configTime\`.
`;

const FEEDER: NativeContent = {
  inputVoltage: "5 V USB for the ESP8266; MG996R on its own 5 V 2 A supply",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB/5 V for the ESP8266; a separate 5 V 2 A supply for the MG996R, grounds joined",
  safetyWarnings: [
    "Never power an MG996R from the NodeMCU. Use a separate 5 V 2 A supply with a common ground and a 1000 uF capacitor.",
    "Keep fingers clear of the auger; the MG996R has enough torque to pinch.",
    "Guard the food hopper so a pet cannot reach the mechanism.",
    "Keep Wi-Fi credentials out of shared code.",
  ],
  codeSnippet: FEEDER_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Adafruit SSD1306", "Adafruit GFX", "Servo (bundled)"],
  markdownGuide: FEEDER_GUIDE,
  pinoutTable: [
    { module: "MG996R", pin: "Signal", targetPin: "D5 (GPIO14)" },
    { module: "MG996R", pin: "+5V / GND", targetPin: "Separate 5 V 2 A / common GND", notes: "1000 uF cap" },
    { module: "Button", pin: "One side", targetPin: "D6 (GPIO12)", notes: "INPUT_PULLUP" },
    { module: "OLED", pin: "SDA / SCL", targetPin: "D2 (GPIO4) / D1 (GPIO5)", notes: "0x3C" },
  ],
};

// ---------------------------------------------------------------------------

export const HOME_AUTOMATION_NATIVE: Record<string, NativeContent> = {
  "rfid-solenoid-smart-door-lock": RFID_LOCK,
  "bluetooth-smart-home-relay": BT_RELAY,
  "motion-activated-security-alarm": PIR_ALARM,
  "wifi-smart-plug-esp8266": PLUG,
  "automated-window-blinds-stepper": BLINDS,
  "ambient-neopixel-desk-lamp": LAMP,
  "rfid-attendance-logger-oled": ATTEND,
  "pir-hallway-nightlight-neopixel": NIGHTLIGHT,
  "auto-pet-feeder-servo": FEEDER,
};
