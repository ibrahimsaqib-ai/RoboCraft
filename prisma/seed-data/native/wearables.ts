// Native (on-site) build content for the WEARABLES & HEALTH catalogue:
// original firmware, guides, pinouts and power notes by RoboCraft. Source
// sites are credited as idea inspiration only. (The heart-rate/SpO2 monitor
// already ships native in native-content.ts.)

import type { NativeContent } from "../native-content";

// ---------------------------------------------------------------------------
// Posture corrector clip

const POSTURE_CODE = `// Posture clip: MPU6050 measures forward tilt; if a slouch persists past a
// grace period, a buzzer nudges you. A long calibration press sets "upright".
#include <Wire.h>

const int MPU = 0x68, BUZZER = 4, CAL_BTN = 2;
float uprightPitch = 0;              // learned good posture
const float SLOUCH_DEG = 15;        // degrees of forward lean allowed
const unsigned long GRACE_MS = 4000; // slouch must persist this long

float pitch() {
  Wire.beginTransmission(MPU); Wire.write(0x3B); Wire.endTransmission(false);
  Wire.requestFrom(MPU, 6, true);
  int16_t ax = Wire.read()<<8 | Wire.read();
  int16_t ay = Wire.read()<<8 | Wire.read();
  int16_t az = Wire.read()<<8 | Wire.read();
  return atan2(-ax, sqrt((float)ay*ay + (float)az*az)) * 57.2958;
}

void setup() {
  pinMode(BUZZER, OUTPUT); pinMode(CAL_BTN, INPUT_PULLUP);
  Wire.begin();
  Wire.beginTransmission(MPU); Wire.write(0x6B); Wire.write(0); Wire.endTransmission(); // wake
  delay(500);
  uprightPitch = pitch();           // assume you start sitting up straight
}

void loop() {
  if (digitalRead(CAL_BTN) == LOW) {        // re-learn upright
    delay(300); uprightPitch = pitch();
    for (int i = 0; i < 2; i++) { tone(BUZZER, 1500, 80); delay(150); }
  }

  float lean = pitch() - uprightPitch;      // positive = leaning forward
  static unsigned long slouchStart = 0;

  if (lean > SLOUCH_DEG) {
    if (slouchStart == 0) slouchStart = millis();
    if (millis() - slouchStart > GRACE_MS) {
      tone(BUZZER, 1000, 200);              // gentle reminder
      delay(800);
    }
  } else {
    slouchStart = 0;                        // sat up: reset the timer
  }
  delay(100);
}
`;

const POSTURE_GUIDE = `## Overview
A small clip you wear on your collar or upper back. The MPU6050 tracks how far you lean forward; if you slouch and stay slouched past a few-second grace period, a buzzer gives a gentle reminder to sit up. A calibration button learns your "upright" so it fits anyone.

## 1. Wiring
Follow the pinout table for every connection.

1. MPU6050: SDA to A4, SCL to A5, VCC to 5V, GND to GND.
2. Buzzer to D4; calibration button between D2 and GND.
3. Mount the MPU6050 so its axes are consistent with how you clip it on.

## 2. Power check
1. On USB for setup; for wear, a small 1S LiPo via a TP4056 with a 3.3 V path, or a Nano-friendly battery.
2. Confirm the MPU6050 answers at 0x68.

## 3. Upload code
1. No IMU library needed; the sketch reads the MPU6050 directly. Select Arduino Nano.
2. Sit up straight, power on (it learns upright at boot), or press the button any time to re-learn.

## 4. Calibration
1. Set \`SLOUCH_DEG\` to how much forward lean you want to allow.
2. Set \`GRACE_MS\` so brief leans (reaching for something) do not trigger it.
3. Press the button whenever you change how the clip sits.

## Troubleshooting
- **Buzzes when upright:** re-calibrate; the clip moved. Or raise \`SLOUCH_DEG\`.
- **Never buzzes:** axis orientation means lean shows as negative; flip the sign or remount.
- **Nonsense angle:** MPU6050 not woken; confirm the 0x6B write.
`;

const POSTURE: NativeContent = {
  inputVoltage: "5 V USB, or a small 1S LiPo via TP4056",
  logicLevel: "LOGIC_5V",
  powerSource: "USB for setup; a small 1S LiPo charged by a TP4056 for wearing",
  safetyWarnings: [
    "The TP4056 charges one 3.7 V cell only; never a 2S pack.",
    "Use a protected LiPo and do not wear it while charging; retire any swollen cell.",
    "This is a comfort aid, not a medical device.",
    "Keep the buzzer volume gentle; it sits near the ear.",
  ],
  codeSnippet: POSTURE_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: [],
  markdownGuide: POSTURE_GUIDE,
  pinoutTable: [
    { module: "MPU6050", pin: "SDA / SCL", targetPin: "A4 / A5", notes: "0x68" },
    { module: "MPU6050", pin: "VCC / GND", targetPin: "5V / GND" },
    { module: "Buzzer", pin: "+", targetPin: "D4" },
    { module: "Calibration button", pin: "One side", targetPin: "D2", notes: "INPUT_PULLUP" },
  ],
};

// ---------------------------------------------------------------------------
// Pedometer step-counter watch

const PEDOMETER_CODE = `// Wristband pedometer: counts steps from accelerometer peaks, shows them on
// an OLED. ESP32 + MPU6050, 18650 via TP4056.
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const int MPU = 0x68;
Adafruit_SSD1306 oled(128, 64, &Wire, -1);

long steps = 0;
float avg = 1.0;                 // running baseline of |accel| in g
bool above = false;
const float THRESH = 0.18;       // g above baseline that counts as a stride
unsigned long lastStep = 0;
const unsigned long MIN_GAP = 250;   // ms; ignore bounces faster than this

float accelMag() {
  Wire.beginTransmission(MPU); Wire.write(0x3B); Wire.endTransmission(false);
  Wire.requestFrom(MPU, 6, true);
  int16_t ax = Wire.read()<<8 | Wire.read();
  int16_t ay = Wire.read()<<8 | Wire.read();
  int16_t az = Wire.read()<<8 | Wire.read();
  float g = sqrt((float)ax*ax + (float)ay*ay + (float)az*az) / 16384.0;  // +/-2g
  return g;
}

void setup() {
  Wire.begin(21, 22);
  Wire.beginTransmission(MPU); Wire.write(0x6B); Wire.write(0); Wire.endTransmission(); // wake
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  oled.setTextColor(SSD1306_WHITE);
}

void loop() {
  float g = accelMag();
  avg = 0.98 * avg + 0.02 * g;          // slow baseline (gravity + drift)
  float dyn = g - avg;                  // dynamic part of the motion

  // Count a step on a rising crossing of the threshold, rate-limited.
  if (!above && dyn > THRESH && millis() - lastStep > MIN_GAP) {
    steps++; above = true; lastStep = millis();
  }
  if (dyn < THRESH * 0.5) above = false;

  oled.clearDisplay();
  oled.setTextSize(1); oled.setCursor(0, 0); oled.println("Steps today");
  oled.setTextSize(3); oled.setCursor(0, 20); oled.println(steps);
  oled.setTextSize(1); oled.setCursor(0, 54);
  oled.print("~"); oled.print(steps * 0.7, 0); oled.print(" m");  // ~0.7 m/step
  oled.display();
  delay(40);                            // ~25 Hz sampling
}
`;

const PEDOMETER_GUIDE = `## Overview
A wrist pedometer. The MPU6050 accelerometer sees the rhythmic bounce of walking; the ESP32 tracks a slow baseline (gravity) and counts a step each time the dynamic motion rises past a threshold, with a minimum gap so one stride is not double-counted. The OLED shows the step count and a rough distance.

## 1. Wiring
Follow the pinout table for every connection.

1. MPU6050 and OLED share I2C: SDA to GPIO21, SCL to GPIO22. MPU6050 to 3V3, OLED to 3V3.
2. Battery: charge an 18650 with a TP4056; power the ESP32 as in the power note.

## 2. Power check
1. On USB, confirm both I2C devices (MPU6050 0x68, OLED 0x3C).
2. For wear, feed the ESP32 3V3 from a 3.3 V LDO off the cell, or VIN while the cell is fresh.

## 3. Upload code
1. Install **Adafruit SSD1306** and **Adafruit GFX**. The MPU6050 is read directly.
2. Upload, strap it on and walk 20 steps to check the count.

## 4. Calibration
1. Tune \`THRESH\` for your gait: lower counts more (and over-counts), higher counts fewer.
2. Set \`MIN_GAP\` to your fastest stride interval.
3. Adjust the 0.7 m/step factor to your stride for a better distance.

## Troubleshooting
- **Over-counts:** raise \`THRESH\` and \`MIN_GAP\`; the baseline filter needs a second to settle after power-up.
- **Misses steps:** lower \`THRESH\`, or mount the sensor where the motion is clearer (wrist beats pocket).
- **Count resets:** add deep-sleep persistence or RTC memory to keep it across naps.
`;

const PEDOMETER: NativeContent = {
  inputVoltage: "5 V USB, or a 1S 18650 via TP4056; sensors at 3.3 V",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB, or a single 18650 charged by a TP4056 (3.3 V LDO into 3V3 for wear)",
  safetyWarnings: [
    "The TP4056 charges one 3.7 V cell only; never a 2S pack.",
    "Use a protected 18650; do not feed a raw 4.2 V cell into the 3V3 pin - use an LDO.",
    "Unplug USB before running from the battery.",
    "This is a fitness toy, not a certified step/health tracker.",
  ],
  codeSnippet: PEDOMETER_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Adafruit SSD1306", "Adafruit GFX"],
  markdownGuide: PEDOMETER_GUIDE,
  pinoutTable: [
    { module: "MPU6050", pin: "SDA / SCL", targetPin: "GPIO21 / GPIO22", notes: "0x68" },
    { module: "MPU6050", pin: "VCC / GND", targetPin: "3V3 / GND" },
    { module: "OLED", pin: "SDA / SCL", targetPin: "GPIO21 / GPIO22", notes: "0x3C" },
    { module: "TP4056", pin: "B+ / B-", targetPin: "18650 + / -" },
  ],
};

// ---------------------------------------------------------------------------

export const WEARABLES_NATIVE: Record<string, NativeContent> = {
  "posture-corrector-imu-buzzer": POSTURE,
  "pedometer-step-counter-watch": PEDOMETER,
};
