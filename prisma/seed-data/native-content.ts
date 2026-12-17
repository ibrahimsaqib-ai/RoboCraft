// Long-form content for RoboCraft's native (COMMUNITY) seed projects:
// firmware, step-by-step guides, pinouts and power specs. Kept apart from
// projects.ts so the catalog list stays readable.

import type { SeedProject } from "./projects";
import { ROBOTICS_NATIVE } from "./native/robotics";
import { IOT_NATIVE } from "./native/iot";
import { HOME_AUTOMATION_NATIVE } from "./native/home-automation";
import { COMPUTER_VISION_NATIVE } from "./native/computer-vision";
import { SENSOR_SYSTEMS_NATIVE } from "./native/sensor-systems";
import { WEARABLES_NATIVE } from "./native/wearables";

export type NativeContent = Pick<
  SeedProject,
  | "markdownGuide"
  | "pinoutTable"
  | "schematicUrl"
  | "inputVoltage"
  | "logicLevel"
  | "powerSource"
  | "safetyWarnings"
  | "codeSnippet"
  | "codeLanguage"
  | "requiredLibraries"
>;

// ---------------------------------------------------------------------------
// 2WD line-following robot

const LINE_FOLLOWER_CODE = `// 2WD line follower: two analog IR sensors + L298N, PD steering.
// Remove the ENA/ENB jumpers on the L298N so D6/D9 control the speed.

const int IN1 = 4, IN2 = 5, ENA = 6;   // left motor
const int IN3 = 7, IN4 = 8, ENB = 9;   // right motor
const int SENSOR_L = A0, SENSOR_R = A1;

const int BASE_SPEED = 140;   // 0-255: lower it if the robot overshoots curves
const float KP = 0.35;        // proportional gain
const float KD = 1.2;         // derivative gain

int baseL = 0, baseR = 0;     // white-surface readings from calibration
int lastError = 0;

void setMotor(int pinA, int pinB, int pinEnable, int speed) {
  speed = constrain(speed, -255, 255);
  digitalWrite(pinA, speed >= 0 ? HIGH : LOW);
  digitalWrite(pinB, speed >= 0 ? LOW : HIGH);
  analogWrite(pinEnable, abs(speed));
}

void calibrate() {
  long sumL = 0, sumR = 0;
  for (int i = 0; i < 50; i++) {
    sumL += analogRead(SENSOR_L);
    sumR += analogRead(SENSOR_R);
    delay(10);
  }
  baseL = sumL / 50;
  baseR = sumR / 50;
}

void setup() {
  int pins[] = {IN1, IN2, ENA, IN3, IN4, ENB};
  for (int pin : pins) pinMode(pin, OUTPUT);

  Serial.begin(115200);
  delay(2000);                // place the robot with both sensors over white
  calibrate();
  Serial.print("Baseline L/R: ");
  Serial.print(baseL);
  Serial.print(" / ");
  Serial.println(baseR);
}

void loop() {
  // TCRT5000 modules read higher over black tape than over a white floor,
  // so a positive value means "this sensor can see the line".
  int left = analogRead(SENSOR_L) - baseL;
  int right = analogRead(SENSOR_R) - baseR;
  int error = left - right;   // > 0: the line is under the left sensor

  int correction = KP * error + KD * (error - lastError);
  lastError = error;

  // Steer toward the line: slow the left wheel when the line is on the left.
  setMotor(IN1, IN2, ENA, BASE_SPEED - correction);
  setMotor(IN3, IN4, ENB, BASE_SPEED + correction);
  delay(5);
}
`;

const LINE_FOLLOWER_GUIDE = `## Overview
Two TCRT5000 IR sensors straddle a strip of black electrical tape. The Uno compares their readings, and the L298N drives each wheel at a different speed to keep the tape centred between them. The steering is a PD controller: the proportional term turns toward the line, the derivative term damps the wobble.

## 1. Wiring
Follow the wiring diagram above; the pinout table lists every connection.

1. Mount both IR sensors at the front of the chassis, 3 to 5 mm above the floor and about 2 cm apart, so the tape fits between them.
2. Pull the **ENA** and **ENB** jumpers off the L298N, then wire IN1/IN2 to D4/D5, ENA to D6, IN3/IN4 to D7/D8 and ENB to D9.
3. Connect the left motor to OUT1/OUT2 and the right motor to OUT3/OUT4.
4. Wire the sensor AO pins to A0 (left) and A1 (right), and power both sensors from the Uno 5V pin and GND.
5. Run the battery positive through a switch to the L298N **+12V** terminal and the Uno **VIN** pin. Join the battery negative, the L298N GND and the Uno GND.

## 2. Power check
1. With the switch off, measure the pack: a charged 2S pack reads 7.4 to 8.4 V. Charge it if it's below 6.4 V.
2. Prop the chassis up so the wheels spin freely, then switch on. The Uno's power LED should light without USB connected.
3. Measure the Uno 5V pin against GND: expect 4.8 to 5.1 V.
4. Touch-check the L298N heatsink and the regulator after a minute. Switch off before changing any wiring.

## 3. Upload code
1. In the Arduino IDE, select **Arduino Uno** as the board. No extra libraries are needed.
2. Paste the firmware from the code block above and upload over USB.
3. Open the Serial Monitor at 115200 baud: after two seconds it prints the baseline readings.

## 4. Calibration
1. Before the firmware finishes booting, set the robot down with **both sensors over white**: the first two seconds record the baseline.
2. Turn each sensor's trimmer until its indicator LED switches cleanly over the tape. The analog output doesn't use it, but it's a quick way to spot a dead sensor.
3. Set \`KD\` to 0 and raise \`KP\` until the robot follows gentle curves. Then raise \`KD\` until the wobble on straights disappears.
4. If a wheel spins backwards, swap that motor's two wires on the L298N. If the robot steers away from the tape, swap the wires on A0 and A1.
5. Lower \`BASE_SPEED\` if it overshoots tight corners.

## Troubleshooting
- **The Uno resets when the motors start:** the pack is low, or the grounds aren't joined.
- **The motors hum but don't turn:** \`BASE_SPEED\` is too low for your motors; try 160 to 200.
- **The readings don't change over the tape:** lower the sensors. Above about 1 cm they can't see the line.
`;

const LINE_FOLLOWER: NativeContent = {
  schematicUrl: "/schematics/line-following-robot-l298n.svg",
  inputVoltage: "7.4 V nominal (2S Li-ion, 6.0–8.4 V)",
  logicLevel: "LOGIC_5V",
  powerSource: "2S 18650 pack through a switch to the L298N +12V and Uno VIN; USB only for programming",
  safetyWarnings: [
    "Charge the 2S pack with a 2S balance charger or a 2S BMS board. Never use a single-cell charger such as the TP4056.",
    "Use protected 18650 cells and switch the pack off before you change any wiring: the L298N +12V terminal carries full battery voltage.",
    "Join the battery, L298N and Arduino grounds. Without a shared ground the motor signals are erratic.",
    "Lift the wheels off the table the first time you power the motors, so the robot can't drive off the edge.",
  ],
  codeSnippet: LINE_FOLLOWER_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: [],
  markdownGuide: LINE_FOLLOWER_GUIDE,
  pinoutTable: [
    { module: "L298N", pin: "IN1", targetPin: "D4", notes: "Left motor direction" },
    { module: "L298N", pin: "IN2", targetPin: "D5", notes: "Left motor direction" },
    { module: "L298N", pin: "ENA", targetPin: "D6 (PWM)", notes: "Left motor speed; remove the jumper" },
    { module: "L298N", pin: "IN3", targetPin: "D7", notes: "Right motor direction" },
    { module: "L298N", pin: "IN4", targetPin: "D8", notes: "Right motor direction" },
    { module: "L298N", pin: "ENB", targetPin: "D9 (PWM)", notes: "Right motor speed; remove the jumper" },
    { module: "L298N", pin: "OUT1 / OUT2", targetPin: "Left motor", notes: "Swap to reverse the wheel" },
    { module: "L298N", pin: "OUT3 / OUT4", targetPin: "Right motor", notes: "Swap to reverse the wheel" },
    { module: "L298N", pin: "+12V", targetPin: "Battery + (via switch)", notes: "7.4 V from the 2S pack" },
    { module: "L298N", pin: "GND", targetPin: "Battery − and Uno GND", notes: "Common ground" },
    { module: "Arduino Uno", pin: "VIN", targetPin: "Battery + (via switch)", notes: "Onboard regulator makes 5 V" },
    { module: "IR sensor (left)", pin: "AO", targetPin: "A0", notes: "Analog reflectance" },
    { module: "IR sensor (right)", pin: "AO", targetPin: "A1", notes: "Analog reflectance" },
    { module: "IR sensors", pin: "VCC / GND", targetPin: "5V / GND", notes: "From the Uno 5V pin" },
  ],
};

// ---------------------------------------------------------------------------
// Desktop ultrasonic radar

const RADAR_CODE = `// Desktop ultrasonic radar: an SG90 sweeps an HC-SR04, an SSD1306 draws the scan.
#include <Servo.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const int SERVO_PIN = 3;
const int TRIG_PIN = 9;
const int ECHO_PIN = 10;
const int MAX_CM = 50;              // range drawn on the outer ring
const int STEP = 2;                 // degrees per servo step
const int SLOTS = 180 / STEP + 1;

Adafruit_SSD1306 display(128, 64, &Wire, -1);
Servo sweep;
byte distances[SLOTS];              // latest echo per angle in cm, 0 = nothing

int readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  unsigned long echoUs = pulseIn(ECHO_PIN, HIGH, 30000UL);
  if (echoUs == 0) return 0;        // no echo within ~5 m
  return echoUs / 58;               // round trip at ~343 m/s
}

void drawScan(int angle, int cm) {
  const int cx = 64, cy = 63, r = 58;
  display.clearDisplay();
  display.drawCircle(cx, cy, r, SSD1306_WHITE);      // MAX_CM
  display.drawCircle(cx, cy, r / 2, SSD1306_WHITE);  // half range

  // Echoes from the sweep, scaled so MAX_CM sits on the outer ring.
  for (int i = 0; i < SLOTS; i++) {
    if (distances[i] == 0) continue;
    float rad = radians(i * STEP);
    int len = (long)distances[i] * r / MAX_CM;
    display.fillCircle(cx + cos(rad) * len, cy - sin(rad) * len, 1, SSD1306_WHITE);
  }

  // The current beam.
  float rad = radians(angle);
  display.drawLine(cx, cy, cx + cos(rad) * r, cy - sin(rad) * r, SSD1306_WHITE);

  display.setCursor(0, 0);
  display.print(angle);
  display.print("deg");
  display.setCursor(98, 0);
  if (cm > 0 && cm <= MAX_CM) {
    display.print(cm);
    display.print("cm");
  } else {
    display.print("--");
  }
  display.display();
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  sweep.attach(SERVO_PIN);

  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println(F("SSD1306 not found: check SDA/SCL and the address"));
    while (true) {}
  }
  Wire.setClock(400000);            // faster I2C keeps the redraw smooth
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
}

void loop() {
  static int angle = 0;
  static int direction = STEP;

  sweep.write(angle);
  delay(25);                        // let the servo settle before measuring

  int cm = readDistanceCm();
  distances[angle / STEP] = (cm > 0 && cm <= MAX_CM) ? cm : 0;
  drawScan(angle, cm);

  angle += direction;
  if (angle >= 180 || angle <= 0) direction = -direction;
}
`;

const RADAR_GUIDE = `## Overview
An SG90 servo sweeps an HC-SR04 from 0° to 180° in 2° steps. At each step the Uno measures the distance and redraws the OLED: anything closer than 50 cm shows up as a dot on a half-circle, with the beam, angle and distance on top.

## 1. Wiring
Follow the wiring diagram above; the pinout table lists every connection.

1. Fix the HC-SR04 to the servo horn so it points straight ahead when the servo sits at 90°.
2. Servo: orange signal wire to D3, red to 5V, brown to GND.
3. HC-SR04: TRIG to D9, ECHO to D10, VCC to 5V, GND to GND.
4. OLED: SDA to A4, SCL to A5, VCC to 5V, GND to GND. Check the pin order printed on your module first: it varies between sellers.
5. Use the breadboard power rails so all three modules share the Uno's 5V and GND.

## 2. Power check
1. Fit a 470 µF electrolytic capacitor across the breadboard rails, with the striped (−) leg on GND.
2. Plug the Uno into USB and measure the 5V rail: expect 4.7 to 5.1 V.
3. If the board resets or the OLED flickers when the servo moves, power the servo from a separate 5 V supply and join its ground to the Uno GND.

## 3. Upload code
1. In the Arduino IDE, open **Library Manager** and install **Adafruit SSD1306**. Accept the prompt to install **Adafruit GFX Library** too. **Servo** ships with the IDE.
2. Select **Arduino Uno**, paste the firmware from the code block above and upload.
3. The servo starts sweeping and the OLED draws the scan.

## 4. Calibration
1. Put a box 20 cm in front of the sensor at 90° and check the distance in the top-right corner. If it's more than a couple of centimetres off, adjust the divisor \`58\` in \`readDistanceCm()\`.
2. If objects on the left are drawn on the right, flip the sign of the x term (\`cos(rad)\`) in \`drawScan()\`.
3. Change \`MAX_CM\` to zoom the display in or out. A smaller \`STEP\` gives a finer scan but a slower sweep.

## Troubleshooting
- **Blank OLED:** the Serial Monitor prints "SSD1306 not found". Check SDA and SCL, or try address \`0x3D\`.
- **The distance is always "--":** TRIG and ECHO are swapped, or nothing is within range.
- **A jittery servo:** add the 470 µF capacitor or give the servo its own supply.
`;

const RADAR: NativeContent = {
  schematicUrl: "/schematics/radar-scanner-oled.svg",
  inputVoltage: "5 V (USB)",
  logicLevel: "LOGIC_5V",
  powerSource: "USB from a computer or a 5 V 2 A adapter; servo optionally on its own 5 V supply",
  safetyWarnings: [
    "The SG90 can draw over 600 mA when it stalls. From the Uno 5V pin that can brown out or reset the board: fit a 470 µF capacitor across the servo supply, or power the servo separately with the grounds joined.",
    "Don't hold the servo horn while it sweeps. A stalled servo heats up and can strip its gears.",
    "Check the OLED's VCC/GND pin order before powering up. Some modules swap them, and reversed power destroys the display.",
  ],
  codeSnippet: RADAR_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Servo", "Adafruit SSD1306", "Adafruit GFX Library"],
  markdownGuide: RADAR_GUIDE,
  pinoutTable: [
    { module: "SG90", pin: "Signal (orange)", targetPin: "D3 (PWM)", notes: "Servo sweep" },
    { module: "SG90", pin: "+5V (red)", targetPin: "5V", notes: "470 µF across +5V/GND" },
    { module: "SG90", pin: "GND (brown)", targetPin: "GND" },
    { module: "HC-SR04", pin: "TRIG", targetPin: "D9" },
    { module: "HC-SR04", pin: "ECHO", targetPin: "D10" },
    { module: "HC-SR04", pin: "VCC / GND", targetPin: "5V / GND" },
    { module: "OLED SSD1306", pin: "SDA", targetPin: "A4", notes: "I2C data, address 0x3C" },
    { module: "OLED SSD1306", pin: "SCL", targetPin: "A5", notes: "I2C clock" },
    { module: "OLED SSD1306", pin: "VCC / GND", targetPin: "5V / GND", notes: "Check the pin order on your board" },
  ],
};

// ---------------------------------------------------------------------------
// Wearable heart rate & SpO2 monitor

const WEARABLE_CODE = `// MAX30102 pulse oximeter on an ESP32 with an SSD1306 readout.
// Not a medical device: the readings are for learning only.
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include "MAX30105.h"          // SparkFun MAX3010x library, works with the MAX30102
#include "spo2_algorithm.h"

const int SDA_PIN = 21;
const int SCL_PIN = 22;
const int BUFFER_LEN = 100;    // 4 s of samples at 25 samples/s
const int NEW_SAMPLES = 25;    // refresh the result every second
const uint32_t FINGER_THRESHOLD = 50000;  // IR level with a finger on the sensor

MAX30105 sensor;
Adafruit_SSD1306 display(128, 64, &Wire, -1);

uint32_t irBuffer[BUFFER_LEN];
uint32_t redBuffer[BUFFER_LEN];
int32_t spo2 = 0, heartRate = 0;
int8_t spo2Valid = 0, heartRateValid = 0;

void showMessage(const char* line1, const char* line2) {
  display.clearDisplay();
  display.setTextSize(1);
  display.setCursor(0, 24);
  display.println(line1);
  display.println(line2);
  display.display();
}

void readSamples(int start, int count) {
  for (int i = start; i < start + count; i++) {
    while (!sensor.available()) sensor.check();   // wait for the next sample
    redBuffer[i] = sensor.getFIFORed();
    irBuffer[i] = sensor.getFIFOIR();
    sensor.nextSample();
  }
}

void showReadings(uint32_t ir) {
  Serial.print("IR ");
  Serial.print(ir);
  Serial.print("  BPM ");
  Serial.print(heartRateValid ? heartRate : 0);
  Serial.print("  SpO2 ");
  Serial.println(spo2Valid ? spo2 : 0);

  if (ir < FINGER_THRESHOLD) {
    showMessage("Place your finger", "on the sensor");
    return;
  }

  display.clearDisplay();
  display.setTextSize(1);
  display.setCursor(0, 0);
  display.print("Pulse oximeter");
  display.setTextSize(2);
  display.setCursor(0, 20);
  display.print("BPM  ");
  if (heartRateValid) display.print(heartRate); else display.print("--");
  display.setCursor(0, 44);
  display.print("SpO2 ");
  if (spo2Valid) {
    display.print(spo2);
    display.print("%");
  } else {
    display.print("--");
  }
  display.display();
}

void setup() {
  Serial.begin(115200);
  Wire.begin(SDA_PIN, SCL_PIN);

  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("SSD1306 not found: check SDA/SCL");
    while (true) delay(1000);
  }
  display.setTextColor(SSD1306_WHITE);

  if (!sensor.begin(Wire, I2C_SPEED_FAST)) {
    showMessage("MAX30102 not found", "Check the wiring");
    while (true) delay(1000);
  }
  // LED brightness 60, average 4, red + IR, 100 Hz, 411 us pulse, 4096 nA range:
  // 100 Hz averaged over 4 gives the 25 samples/s the Maxim algorithm expects.
  sensor.setup(60, 4, 2, 100, 411, 4096);

  showMessage("Place your finger", "on the sensor");
  readSamples(0, BUFFER_LEN);
}

void loop() {
  maxim_heart_rate_and_oxygen_saturation(irBuffer, BUFFER_LEN, redBuffer,
                                         &spo2, &spo2Valid, &heartRate, &heartRateValid);
  showReadings(irBuffer[BUFFER_LEN - 1]);

  // Keep the newest 75 samples and read 25 fresh ones (one more second).
  for (int i = NEW_SAMPLES; i < BUFFER_LEN; i++) {
    redBuffer[i - NEW_SAMPLES] = redBuffer[i];
    irBuffer[i - NEW_SAMPLES] = irBuffer[i];
  }
  readSamples(BUFFER_LEN - NEW_SAMPLES, NEW_SAMPLES);
}
`;

const WEARABLE_GUIDE = `## Overview
The MAX30102 shines red and infrared light into a fingertip and measures how much comes back. The ESP32 collects four seconds of samples, runs Maxim's reference algorithm to estimate heart rate and blood oxygen (SpO2), and updates the OLED every second.

**This is not a medical device.** It's a learning project, and its readings can be wrong.

## 1. Wiring
Follow the wiring diagram above; the pinout table lists every connection.

1. Both modules share one I2C bus: wire each SDA to **GPIO21** and each SCL to **GPIO22**.
2. Power both modules from the ESP32 **3V3** pin and GND. Don't use VIN: it carries 5 V from USB, and the ESP32's pins aren't 5 V tolerant.
3. Leave the MAX30102 INT pin unconnected; the firmware polls the sensor.

## 2. Power check
1. Plug the ESP32 into USB and measure 3V3 against GND: expect 3.2 to 3.4 V.
2. Once the firmware runs, the MAX30102's red LED glows faintly.
3. **Optional battery build:** charge a protected 1S 3.7 V LiPo with the TP4056, then feed 3V3 through a low-dropout 3.3 V regulator (HT7333 or MCP1700). The DevKit's own regulator needs more than about 4.3 V, so it can't run from a single cell. Unplug USB whenever the battery is switched on.

## 3. Upload code
1. In the Arduino IDE, open **Boards Manager**, install **esp32** by Espressif and select **ESP32 Dev Module**.
2. In **Library Manager**, install **SparkFun MAX3010x Pulse and Proximity Sensor Library**, **Adafruit SSD1306** and **Adafruit GFX Library**.
3. Paste the firmware from the code block above and upload. If the upload stalls at "Connecting...", hold the BOOT button until it starts.
4. Open the Serial Monitor at 115200 baud to see the raw IR level next to each reading.

## 4. Calibration
1. Rest a fingertip on the sensor with light, steady pressure. Pressing hard squeezes out the blood and skews the result.
2. Keep still for about five seconds: the first values after you place your finger aren't reliable.
3. If the display asks for a finger while one is on the sensor, lower \`FINGER_THRESHOLD\`. If it shows numbers with no finger, raise it. The Serial Monitor shows the IR level to aim for.
4. A velcro strap or a printed clip keeps the pressure constant and cuts motion noise.
5. Compare against a commercial fingertip oximeter. Expect a difference of a few beats per minute and a few percent.

## Troubleshooting
- **"MAX30102 not found":** check SDA and SCL. Some purple MAX30102 boards pull I2C up to 1.8 V; set their pull-up jumper to 3.3 V or add 4.7 kΩ pull-ups to 3V3.
- **The values jump around:** you're moving or pressing too hard. Shade the sensor from bright light.
- **SpO2 shows "--":** the algorithm rejected that window. Hold still and it recovers within a few seconds.
`;

const WEARABLE: NativeContent = {
  schematicUrl: "/schematics/wearable-heart-rate-spo2-monitor.svg",
  inputVoltage: "5 V USB; modules run at 3.3 V",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB from a computer or power bank; optional 1S 3.7 V LiPo via TP4056 and a 3.3 V LDO",
  safetyWarnings: [
    "Not a medical device. The readings can be wrong: never use them to diagnose or monitor a health condition.",
    "The TP4056 charges a single 3.7 V cell only. Never connect it to a 2S (7.4 V) pack.",
    "Use a protected LiPo (a TP4056 board with the DW01 protection chip). Don't wear the device while it charges, and retire any cell that is swollen or damaged.",
    "Power the sensor and OLED from 3V3, not VIN: the ESP32's pins aren't 5 V tolerant.",
    "In the battery build, unplug USB before switching the battery on, so the two supplies never feed each other.",
  ],
  codeSnippet: WEARABLE_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: [
    "SparkFun MAX3010x Pulse and Proximity Sensor Library",
    "Adafruit SSD1306",
    "Adafruit GFX Library",
  ],
  markdownGuide: WEARABLE_GUIDE,
  pinoutTable: [
    { module: "MAX30102", pin: "SDA", targetPin: "GPIO21", notes: "Shared I2C bus, address 0x57" },
    { module: "MAX30102", pin: "SCL", targetPin: "GPIO22", notes: "Shared I2C bus" },
    { module: "MAX30102", pin: "VIN", targetPin: "3V3", notes: "Not VIN/5V" },
    { module: "MAX30102", pin: "GND", targetPin: "GND" },
    { module: "MAX30102", pin: "INT", targetPin: "Not connected", notes: "The firmware polls the sensor" },
    { module: "OLED SSD1306", pin: "SDA", targetPin: "GPIO21", notes: "Shared I2C bus, address 0x3C" },
    { module: "OLED SSD1306", pin: "SCL", targetPin: "GPIO22", notes: "Shared I2C bus" },
    { module: "OLED SSD1306", pin: "VCC / GND", targetPin: "3V3 / GND" },
  ],
};

const RAW_NATIVE_CONTENT: Record<string, NativeContent> = {
  "line-following-robot-l298n": LINE_FOLLOWER,
  "radar-scanner-oled": RADAR,
  "wearable-heart-rate-spo2-monitor": WEARABLE,
  ...ROBOTICS_NATIVE,
  ...IOT_NATIVE,
  ...HOME_AUTOMATION_NATIVE,
  ...COMPUTER_VISION_NATIVE,
  ...SENSOR_SYSTEMS_NATIVE,
  ...WEARABLES_NATIVE,
};

// Every native project ships a wiring schematic served from
// /public/schematics/<slug>.svg (generated from the project's pinout). Fill in
// any entry that doesn't set one explicitly so re-seeding keeps the diagrams
// in sync with the catalog.
export const NATIVE_CONTENT: Record<string, NativeContent> = Object.fromEntries(
  Object.entries(RAW_NATIVE_CONTENT).map(([slug, content]) => [
    slug,
    content.schematicUrl
      ? content
      : { ...content, schematicUrl: `/schematics/${slug}.svg` },
  ])
);
