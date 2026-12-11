// Native (on-site) build content for the SENSOR SYSTEMS catalogue: original
// firmware, guides, pinouts and power notes by RoboCraft. Source sites are
// credited as idea inspiration only.

import type { NativeContent } from "../native-content";

// ---------------------------------------------------------------------------
// Digital spirit level / inclinometer

const LEVEL_CODE = `// Digital spirit level: MPU6050 pitch & roll on an OLED, button zeroes it.
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const int MPU = 0x68, BUTTON = 2;
Adafruit_SSD1306 oled(128, 64, &Wire, -1);
float offP = 0, offR = 0;          // zero offsets

void readAngles(float& pitch, float& roll) {
  Wire.beginTransmission(MPU); Wire.write(0x3B); Wire.endTransmission(false);
  Wire.requestFrom(MPU, 6, true);
  int16_t ax = Wire.read()<<8 | Wire.read();
  int16_t ay = Wire.read()<<8 | Wire.read();
  int16_t az = Wire.read()<<8 | Wire.read();
  pitch = atan2(-ax, sqrt((float)ay*ay + (float)az*az)) * 57.2958;
  roll  = atan2(ay, az) * 57.2958;
}

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);
  Wire.begin();
  Wire.beginTransmission(MPU); Wire.write(0x6B); Wire.write(0); Wire.endTransmission(); // wake
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  oled.setTextColor(SSD1306_WHITE);
}

void loop() {
  float p, r; readAngles(p, r);
  if (digitalRead(BUTTON) == LOW) { offP = p; offR = r; delay(200); }  // zero on this surface
  p -= offP; r -= offR;

  oled.clearDisplay();
  oled.setTextSize(1); oled.setCursor(0, 0); oled.println("Digital Level");
  oled.setTextSize(2);
  oled.setCursor(0, 18); oled.print("P "); oled.print(p, 1);
  oled.setCursor(0, 42); oled.print("R "); oled.print(r, 1);
  // a simple bubble: centre marker + dot that drifts with roll
  oled.drawCircle(96, 40, 18, SSD1306_WHITE);
  oled.fillCircle(96 + (int)constrain(r, -18, 18), 40, 3, SSD1306_WHITE);
  oled.display();
  delay(80);
}
`;

const LEVEL_GUIDE = `## Overview
The MPU6050's accelerometer tells gravity's direction, which gives the pitch and roll of whatever it is bolted to. The OLED shows both angles and a little bubble. A button zeroes the reading so you can level against any reference surface, not just true horizontal.

## 1. Wiring
Follow the pinout table for every connection.

1. MPU6050 and OLED share I2C: SDA to A4, SCL to A5, both VCC to 5V, GND to GND.
2. Button between D2 and GND (internal pull-up).
3. Mount the MPU6050 flat and rigid; a loose sensor gives jumpy angles.

## 2. Power check
1. On USB the 5 V rail runs both I2C parts fine.
2. Confirm both devices answer: OLED at 0x3C, MPU6050 at 0x68.

## 3. Upload code
1. Install **Adafruit SSD1306** and **Adafruit GFX**. The sketch talks to the MPU6050 directly, no IMU library needed.
2. Upload and lay the level on a flat surface.

## 4. Calibration
1. Put it on a known-flat surface and press the button to zero.
2. Only the accelerometer is used, so readings are steady but react slowly; that is ideal for a level.
3. For tenths-of-a-degree work, average several reads.

## Troubleshooting
- **Angles drift slowly:** normal temperature drift; press zero again.
- **Blank OLED:** wrong address (try 0x3D) or I2C wiring.
- **Reads nonsense:** MPU6050 not woken; confirm the 0x6B write ran.
`;

const LEVEL: NativeContent = {
  inputVoltage: "5 V (USB)",
  logicLevel: "LOGIC_5V",
  powerSource: "USB from a computer or a 5 V adapter / power bank",
  safetyWarnings: [
    "Mount the MPU6050 rigidly; a loose sensor makes the angle jump.",
    "Check the OLED VCC/GND order before powering up.",
  ],
  codeSnippet: LEVEL_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Adafruit SSD1306", "Adafruit GFX"],
  markdownGuide: LEVEL_GUIDE,
  pinoutTable: [
    { module: "MPU6050", pin: "SDA / SCL", targetPin: "A4 / A5", notes: "0x68" },
    { module: "OLED", pin: "SDA / SCL", targetPin: "A4 / A5", notes: "0x3C" },
    { module: "Both", pin: "VCC / GND", targetPin: "5V / GND" },
    { module: "Button", pin: "One side", targetPin: "D2", notes: "INPUT_PULLUP; zero" },
  ],
};

// ---------------------------------------------------------------------------
// Ultrasonic tape measure

const TAPE_CODE = `// Ultrasonic tape measure: HC-SR04 distance in cm + inches on a 16x2 LCD,
// with a hold button to freeze the reading.
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

const int TRIG = 9, ECHO = 10, HOLD = 2;
LiquidCrystal_I2C lcd(0x27, 16, 2);
bool held = false; float frozen = 0;

float readCm() {
  long sum = 0; int n = 0;
  for (int i = 0; i < 5; i++) {                 // median-ish: average 5 reads
    digitalWrite(TRIG, LOW);  delayMicroseconds(2);
    digitalWrite(TRIG, HIGH); delayMicroseconds(10);
    digitalWrite(TRIG, LOW);
    unsigned long us = pulseIn(ECHO, HIGH, 30000UL);
    if (us) { sum += us; n++; }
    delay(10);
  }
  return n ? (sum / n) / 58.0 : -1;
}

void setup() {
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT); pinMode(HOLD, INPUT_PULLUP);
  lcd.init(); lcd.backlight();
  lcd.print("Ultrasonic tape");
  delay(1000); lcd.clear();
}

void loop() {
  static bool last = HIGH;
  bool b = digitalRead(HOLD);
  if (last == HIGH && b == LOW) held = !held;   // toggle hold
  last = b;

  float cm = held ? frozen : readCm();
  if (!held) frozen = cm;

  lcd.setCursor(0, 0);
  if (cm < 0) lcd.print("out of range    ");
  else { lcd.print(cm, 1); lcd.print(" cm       "); }
  lcd.setCursor(0, 1);
  if (cm >= 0) { lcd.print(cm / 2.54, 1); lcd.print(" in   "); }
  lcd.print(held ? "HOLD" : "    ");
  delay(120);
}
`;

const TAPE_GUIDE = `## Overview
Point the HC-SR04 at a wall and read the distance in centimetres and inches on a 16x2 LCD. A hold button freezes the current reading so you can note it without keeping the sensor perfectly still. Averaging several pings smooths the number.

## 1. Wiring
Follow the pinout table for every connection.

1. HC-SR04: TRIG to D9, ECHO to D10, VCC to 5V, GND to GND.
2. LCD: SDA to A4, SCL to A5, VCC to 5V, GND to GND.
3. Hold button between D2 and GND.

## 2. Power check
1. On USB everything runs from 5 V; no special supply needed.
2. Turn the LCD contrast trimmer until the text is crisp.

## 3. Upload code
1. Install **LiquidCrystal_I2C**. Upload.
2. Aim at a flat surface perpendicular to the sensor for the best reading.

## 4. Calibration
1. The divisor 58 converts microseconds to cm at room temperature. Tweak it slightly if a known 30 cm reads off.
2. The HC-SR04 is unreliable below ~3 cm and above ~4 m, and at steep angles.

## Troubleshooting
- **Jumpy numbers:** soft or angled surface scatters the echo; aim square and the averaging helps.
- **Always out of range:** TRIG/ECHO swapped or nothing in range.
- **Blank LCD:** wrong address (try 0x3F) or contrast.
`;

const TAPE: NativeContent = {
  inputVoltage: "5 V (USB)",
  logicLevel: "LOGIC_5V",
  powerSource: "USB from a computer or a 5 V power bank for a handheld build",
  safetyWarnings: [
    "The HC-SR04 is unreliable very close (<3 cm), far (>4 m) and at steep angles.",
    "Check the LCD contrast trimmer if the screen looks blank.",
  ],
  codeSnippet: TAPE_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["LiquidCrystal_I2C"],
  markdownGuide: TAPE_GUIDE,
  pinoutTable: [
    { module: "HC-SR04", pin: "TRIG / ECHO", targetPin: "D9 / D10" },
    { module: "HC-SR04", pin: "VCC / GND", targetPin: "5V / GND" },
    { module: "LCD 16x2 I2C", pin: "SDA / SCL", targetPin: "A4 / A5", notes: "0x27" },
    { module: "Hold button", pin: "One side", targetPin: "D2", notes: "INPUT_PULLUP" },
  ],
};

// ---------------------------------------------------------------------------
// Reaction time tester

const REACTION_CODE = `// Reaction-time game: after a random wait an LED lights; press your button
// fast. Best time is kept. Two players, one LCD scoreboard.
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

const int LED = 13, P1 = 2, P2 = 3;
LiquidCrystal_I2C lcd(0x27, 16, 2);
unsigned long best = 999999;

void setup() {
  pinMode(LED, OUTPUT);
  pinMode(P1, INPUT_PULLUP); pinMode(P2, INPUT_PULLUP);
  lcd.init(); lcd.backlight();
  randomSeed(analogRead(A0));
  lcd.print("Press to start");
}

void loop() {
  // wait for either button to start a round
  while (digitalRead(P1) == HIGH && digitalRead(P2) == HIGH) {}
  lcd.clear(); lcd.print("Get ready...");
  delay(random(1500, 4000));

  // false start?
  if (digitalRead(P1) == LOW || digitalRead(P2) == LOW) {
    lcd.clear(); lcd.print("Too soon!"); delay(1500);
    lcd.clear(); lcd.print("Press to start"); return;
  }

  digitalWrite(LED, HIGH);
  unsigned long t0 = millis();
  while (digitalRead(P1) == HIGH && digitalRead(P2) == HIGH) {}
  unsigned long rt = millis() - t0;
  int winner = digitalRead(P1) == LOW ? 1 : 2;
  digitalWrite(LED, LOW);

  if (rt < best) best = rt;
  lcd.clear();
  lcd.setCursor(0, 0); lcd.print("P"); lcd.print(winner); lcd.print(": "); lcd.print(rt); lcd.print(" ms");
  lcd.setCursor(0, 1); lcd.print("Best: "); lcd.print(best); lcd.print(" ms");
  delay(2500);
  lcd.clear(); lcd.print("Press to start");
}
`;

const REACTION_GUIDE = `## Overview
A two-player reflex game. After a random pause the LED flashes on; the first player to hit their button wins, and the LCD shows their time in milliseconds plus the best score so far. Pressing before the light is a false start. A fun way to teach timing with \`millis()\` and input handling.

## 1. Wiring
Follow the pinout table for every connection.

1. LED to D13 through a 220 O resistor.
2. Player 1 button between D2 and GND, player 2 between D3 and GND (internal pull-ups).
3. LCD: SDA to A4, SCL to A5, VCC to 5V, GND to GND.

## 2. Power check
1. All 5 V over USB. Set the LCD contrast.

## 3. Upload code
1. Install **LiquidCrystal_I2C**. Upload.
2. \`randomSeed(analogRead(A0))\` needs A0 left floating for a different sequence each power-up.

## 4. Calibration
1. Change the \`random(1500, 4000)\` range for a shorter or longer suspense.
2. Add a reset button or EEPROM to keep the best score across power cycles.

## Troubleshooting
- **Same delay every game:** A0 is tied to something; leave it floating.
- **Registers a press you didn't make:** add a tiny debounce delay.
- **Blank LCD:** wrong I2C address or contrast.
`;

const REACTION: NativeContent = {
  inputVoltage: "5 V (USB)",
  logicLevel: "LOGIC_5V",
  powerSource: "USB from a computer or a 5 V adapter",
  safetyWarnings: [
    "Add a 220 O series resistor for the LED.",
    "Leave A0 floating so the random seed varies.",
  ],
  codeSnippet: REACTION_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["LiquidCrystal_I2C"],
  markdownGuide: REACTION_GUIDE,
  pinoutTable: [
    { module: "LED", pin: "+", targetPin: "D13", notes: "220 O series" },
    { module: "Button P1", pin: "One side", targetPin: "D2", notes: "INPUT_PULLUP" },
    { module: "Button P2", pin: "One side", targetPin: "D3", notes: "INPUT_PULLUP" },
    { module: "LCD 16x2 I2C", pin: "SDA / SCL", targetPin: "A4 / A5", notes: "0x27" },
  ],
};

// ---------------------------------------------------------------------------
// Barometric altimeter / variometer

const ALTIMETER_CODE = `// Barometric altimeter + variometer: BME280 altitude and vertical speed,
// shown on an OLED. ESP32 on an 18650 (via TP4056).
#include <Wire.h>
#include <Adafruit_BME280.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

float seaLevel = 1013.25;          // hPa; set on the ground to zero your altitude
Adafruit_BME280 bme;
Adafruit_SSD1306 oled(128, 64, &Wire, -1);
const int ZERO_BTN = 15;

float alt = 0, lastAlt = 0; unsigned long lastT = 0;

void setup() {
  Wire.begin(21, 22);
  pinMode(ZERO_BTN, INPUT_PULLUP);
  bme.begin(0x76);
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  oled.setTextColor(SSD1306_WHITE);
  lastT = millis();
}

void loop() {
  if (digitalRead(ZERO_BTN) == LOW) seaLevel = bme.readPressure() / 100.0;  // zero here
  alt = bme.readAltitude(seaLevel);

  unsigned long now = millis();
  float dt = (now - lastT) / 1000.0; lastT = now;
  float vario = dt > 0 ? (alt - lastAlt) / dt : 0;     // m/s
  lastAlt = alt;

  oled.clearDisplay();
  oled.setTextSize(1); oled.setCursor(0, 0); oled.println("Altimeter");
  oled.setTextSize(2); oled.setCursor(0, 16);
  oled.print(alt, 1); oled.println(" m");
  oled.setTextSize(1); oled.setCursor(0, 48);
  oled.print("Vario "); oled.print(vario, 1); oled.println(" m/s");
  oled.display();
  delay(250);
}
`;

const ALTIMETER_GUIDE = `## Overview
The BME280 measures air pressure precisely enough to resolve a metre or two of altitude. The ESP32 converts pressure to height above a reference you set on the ground, and also shows the vertical speed (variometer) - handy for hiking, drones or model rockets. Runs off a single 18650.

## 1. Wiring
Follow the pinout table for every connection.

1. BME280 and OLED share I2C: SDA to GPIO21, SCL to GPIO22. BME280 to 3V3; OLED to 3V3.
2. Zero button between GPIO15 and GND. (GPIO15 must not be held LOW at boot, and a button idles HIGH, so it is safe.)
3. Battery: charge the 18650 with a TP4056; see the power note for feeding the ESP32.

## 2. Power check
1. On USB, confirm the BME280 at 0x76 and OLED at 0x3C.
2. Battery: a TP4056 charges the cell; feed the ESP32 via its 3V3 pin from a 3.3 V LDO, or use VIN only when the cell is freshly charged (DevKit regulators need > ~4.3 V).

## 3. Upload code
1. Install **Adafruit BME280**, **Adafruit Unified Sensor**, **Adafruit SSD1306**, **Adafruit GFX**.
2. Upload, then press the zero button at your starting height.

## 4. Calibration
1. Pressure drifts with weather; re-zero before each session.
2. The vario is noisy from raw differences; average a few samples or add a light low-pass filter for a smoother number.

## Troubleshooting
- **Altitude wanders:** weather pressure changing, or the sensor self-heating; re-zero.
- **"not found":** BME280 at 0x77 instead of 0x76.
- **Jumpy vario:** filter it; raw per-sample difference is naturally noisy.
`;

const ALTIMETER: NativeContent = {
  inputVoltage: "5 V USB, or a 1S 18650 via TP4056; sensors at 3.3 V",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB, or a single 18650 charged by a TP4056 (3.3 V LDO into the 3V3 pin for battery use)",
  safetyWarnings: [
    "The TP4056 charges one 3.7 V cell only; never a 2S pack.",
    "Use a protected 18650; do not feed a raw 4.2 V cell into the 3V3 pin - use an LDO.",
    "Unplug USB before running from the battery.",
    "Sensors are 3.3 V; power them from 3V3.",
  ],
  codeSnippet: ALTIMETER_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Adafruit BME280", "Adafruit Unified Sensor", "Adafruit SSD1306", "Adafruit GFX"],
  markdownGuide: ALTIMETER_GUIDE,
  pinoutTable: [
    { module: "BME280", pin: "SDA / SCL", targetPin: "GPIO21 / GPIO22", notes: "3V3; 0x76" },
    { module: "OLED", pin: "SDA / SCL", targetPin: "GPIO21 / GPIO22", notes: "0x3C" },
    { module: "Zero button", pin: "One side", targetPin: "GPIO15", notes: "INPUT_PULLUP" },
    { module: "TP4056", pin: "B+ / B-", targetPin: "18650 + / -" },
  ],
};

// ---------------------------------------------------------------------------
// BLE gyro air-mouse

const AIRMOUSE_CODE = `// BLE air-mouse: MPU6050 gyro moves the cursor; two buttons left/right click.
// Uses the ESP32-BLE-Mouse library (install the T-vK / ESP32 BLE Mouse).
#include <Wire.h>
#include <BleMouse.h>

const int MPU = 0x68, LEFT_BTN = 32, RIGHT_BTN = 33;
BleMouse mouse("RoboCraft Air Mouse", "RoboCraft", 100);
const float SENS = 0.6;            // cursor speed per deg/s

void gyro(float& gx, float& gy) {
  Wire.beginTransmission(MPU); Wire.write(0x43); Wire.endTransmission(false);  // GYRO_XOUT
  Wire.requestFrom(MPU, 6, true);
  int16_t x = Wire.read()<<8 | Wire.read();
  int16_t y = Wire.read()<<8 | Wire.read();
  (void)(Wire.read()<<8 | Wire.read());   // z
  gx = x / 131.0; gy = y / 131.0;         // deg/s at +/-250 dps
}

void setup() {
  Wire.begin(21, 22);
  Wire.beginTransmission(MPU); Wire.write(0x6B); Wire.write(0); Wire.endTransmission(); // wake
  pinMode(LEFT_BTN, INPUT_PULLUP); pinMode(RIGHT_BTN, INPUT_PULLUP);
  mouse.begin();
}

void loop() {
  if (!mouse.isConnected()) { delay(200); return; }
  float gx, gy; gyro(gx, gy);

  // Map wrist rotation to cursor movement; small deadband removes drift.
  int dx = (abs(gy) > 1.5) ? (int)(-gy * SENS) : 0;
  int dy = (abs(gx) > 1.5) ? (int)(gx * SENS) : 0;
  if (dx || dy) mouse.move(dx, dy);

  static bool lL = HIGH, lR = HIGH;
  bool l = digitalRead(LEFT_BTN), r = digitalRead(RIGHT_BTN);
  if (lL == HIGH && l == LOW) mouse.click(MOUSE_LEFT);
  if (lR == HIGH && r == LOW) mouse.click(MOUSE_RIGHT);
  lL = l; lR = r;
  delay(10);
}
`;

const AIRMOUSE_GUIDE = `## Overview
Wave an ESP32 in your hand and the laptop cursor follows. The MPU6050's gyroscope measures wrist rotation, which the ESP32 turns into cursor movement and sends over Bluetooth Low Energy as a standard HID mouse. Two buttons give left and right click - a neat presenter/clicker.

## 1. Wiring
Follow the pinout table for every connection.

1. MPU6050: SDA to GPIO21, SCL to GPIO22, VCC to 3V3, GND to GND.
2. Left button between GPIO32 and GND; right button between GPIO33 and GND.
3. Power over USB or a small LiPo via TP4056.

## 2. Power check
1. On USB, confirm the MPU6050 answers at 0x68.
2. The ESP32 advertises as "RoboCraft Air Mouse"; pair it from your laptop's Bluetooth settings.

## 3. Upload code
1. Install the **ESP32 BLE Mouse** library (T-vK). Select ESP32 Dev Module.
2. Upload, then pair from the laptop. No driver needed - it is a standard HID device.

## 4. Calibration
1. Raise or lower \`SENS\` for cursor speed.
2. Widen the \`1.5\` deadband if the cursor drifts at rest.
3. Swap \`gx\`/\`gy\` or signs if the axes feel rotated for how you hold it.

## Troubleshooting
- **Won't pair:** some OSes cache old HID devices; remove and re-pair. The library needs a recent esp32 core.
- **Cursor drifts:** increase the deadband; the gyro has a small bias.
- **Backwards axes:** flip the sign on \`dx\`/\`dy\`.
`;

const AIRMOUSE: NativeContent = {
  inputVoltage: "5 V USB, or a 1S LiPo via TP4056; MPU6050 at 3.3 V",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB or a small 1S LiPo charged by a TP4056",
  safetyWarnings: [
    "The TP4056 charges one 3.7 V cell only.",
    "Power the MPU6050 from 3V3.",
    "A BLE HID device can control the paired computer; only pair with your own.",
  ],
  codeSnippet: AIRMOUSE_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["ESP32 BLE Mouse (T-vK)"],
  markdownGuide: AIRMOUSE_GUIDE,
  pinoutTable: [
    { module: "MPU6050", pin: "SDA / SCL", targetPin: "GPIO21 / GPIO22", notes: "0x68" },
    { module: "MPU6050", pin: "VCC / GND", targetPin: "3V3 / GND" },
    { module: "Left button", pin: "One side", targetPin: "GPIO32", notes: "INPUT_PULLUP" },
    { module: "Right button", pin: "One side", targetPin: "GPIO33", notes: "INPUT_PULLUP" },
  ],
};

// ---------------------------------------------------------------------------
// Servo analog dial thermometer

const DIAL_CODE = `// Retro dial thermometer: a DHT11 reading sweeps an SG90 across a scale.
#include <Servo.h>
#include <DHT.h>

#define DHTPIN 2
DHT dht(DHTPIN, DHT11);
Servo needle;

const float T_MIN = 0, T_MAX = 50;      // scale endpoints in C
const int ANGLE_MIN = 10, ANGLE_MAX = 170;

void setup() {
  dht.begin();
  needle.attach(9);
  needle.write(ANGLE_MIN);
  delay(500);
}

void loop() {
  float t = dht.readTemperature();
  if (!isnan(t)) {
    int angle = map((int)(t * 10), (int)(T_MIN * 10), (int)(T_MAX * 10), ANGLE_MIN, ANGLE_MAX);
    angle = constrain(angle, ANGLE_MIN, ANGLE_MAX);
    needle.write(angle);
  }
  delay(2000);                 // DHT11 updates slowly
}
`;

const DIAL_GUIDE = `## Overview
A charming analog gauge: a DHT11 reads the temperature and an SG90 servo swings a printed pointer across a hand-drawn scale, like an old dial thermometer. Great for teaching sensor-to-actuator mapping with \`map()\`.

## 1. Wiring
Follow the pinout table for every connection.

1. DHT11 data to D2, VCC to 5V, GND to GND (a 10 kO pull-up on data helps if your module lacks one).
2. Servo signal to D9, red to 5V, brown to GND.

## 2. Power check
1. On USB the single servo and DHT11 are fine; add a 470 uF capacitor if the servo twitches.

## 3. Upload code
1. Install the **DHT sensor library**; **Servo** is bundled.
2. Print a scale from \`T_MIN\` to \`T_MAX\` and mount the needle at \`ANGLE_MIN\` when cold.

## 4. Calibration
1. Set \`T_MIN\`/\`T_MAX\` to your climate and \`ANGLE_MIN\`/\`ANGLE_MAX\` to your servo's usable sweep.
2. At power-up, nudge the needle onto the printed scale's start.

## Troubleshooting
- **Needle slams to one end:** temperature is outside the scale; the \`constrain\` keeps it pinned, so widen the range.
- **nan temperature:** DHT wiring or pull-up.
- **Jittery needle:** DHT11 noise; the 2 s update and a capacitor smooth it.
`;

const DIAL: NativeContent = {
  inputVoltage: "5 V (USB)",
  logicLevel: "LOGIC_5V",
  powerSource: "USB from a computer or a 5 V adapter",
  safetyWarnings: [
    "Add a 470 uF capacitor across the servo supply if the needle twitches.",
    "A 10 kO pull-up on the DHT11 data line helps for a bare sensor.",
    "Do not hold the needle while the servo moves.",
  ],
  codeSnippet: DIAL_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["DHT sensor library", "Servo (bundled)"],
  markdownGuide: DIAL_GUIDE,
  pinoutTable: [
    { module: "DHT11", pin: "DATA", targetPin: "D2", notes: "10 kO pull-up to 5V" },
    { module: "DHT11", pin: "VCC / GND", targetPin: "5V / GND" },
    { module: "SG90", pin: "Signal", targetPin: "D9" },
    { module: "SG90", pin: "+5V / GND", targetPin: "5V / GND" },
  ],
};

// ---------------------------------------------------------------------------

export const SENSOR_SYSTEMS_NATIVE: Record<string, NativeContent> = {
  "digital-spirit-level-mpu6050": LEVEL,
  "ultrasonic-tape-measure-lcd": TAPE,
  "reaction-time-tester-lcd": REACTION,
  "barometric-altimeter-bme280": ALTIMETER,
  "air-mouse-mpu6050-ble": AIRMOUSE,
  "servo-analog-dial-thermometer": DIAL,
};
