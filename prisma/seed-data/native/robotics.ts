// Native (on-site) build content for the ROBOTICS catalogue: original
// firmware, step-by-step guides, pinouts and power notes written by RoboCraft.
// All original work; the source sites listed on each project are credited as
// idea inspiration only.

import type { NativeContent } from "../native-content";

// ---------------------------------------------------------------------------
// Obstacle-avoiding ultrasonic rover

const OBSTACLE_CAR_CODE = `// Obstacle-avoiding rover: HC-SR04 on an SG90, two TT motors via L298N.
#include <Servo.h>

const int ENA = 5, IN1 = 2, IN2 = 4;    // left motor
const int ENB = 6, IN3 = 7, IN4 = 8;    // right motor
const int TRIG = 11, ECHO = 12;
const int SERVO_PIN = 9;

const int SPEED = 170;      // 0-255 cruise speed
const int STOP_CM = 25;     // brake when something is closer than this

Servo scanner;

long readCm() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long us = pulseIn(ECHO, HIGH, 30000UL);
  return us == 0 ? 999 : us / 58;   // 999 = nothing within range
}

void drive(int l, int r) {
  digitalWrite(IN1, l >= 0); digitalWrite(IN2, l < 0);
  digitalWrite(IN3, r >= 0); digitalWrite(IN4, r < 0);
  analogWrite(ENA, abs(l));
  analogWrite(ENB, abs(r));
}

void setup() {
  int outs[] = {ENA, IN1, IN2, ENB, IN3, IN4, TRIG};
  for (int p : outs) pinMode(p, OUTPUT);
  pinMode(ECHO, INPUT);
  scanner.attach(SERVO_PIN);
  scanner.write(90);        // look straight ahead
  delay(500);
}

void loop() {
  if (readCm() > STOP_CM) {
    drive(SPEED, SPEED);    // the path is clear
    return;
  }

  drive(0, 0);              // stop and look around
  delay(200);

  scanner.write(150); delay(350);
  long left = readCm();
  scanner.write(30);  delay(500);
  long right = readCm();
  scanner.write(90);  delay(300);

  if (left < STOP_CM && right < STOP_CM) {
    drive(-SPEED, SPEED);   // boxed in: spin until clear
    delay(500);
  } else if (left > right) {
    drive(-SPEED, SPEED);   // turn left
    delay(350);
  } else {
    drive(SPEED, -SPEED);   // turn right
    delay(350);
  }
}
`;

const OBSTACLE_CAR_GUIDE = `## Overview
An SG90 servo carries an HC-SR04 at the front of the rover. While the path ahead is clear the robot drives straight. When something comes within 25 cm it stops, sweeps the sensor left and right, compares the two distances and turns toward the side with more room.

## 1. Wiring
Follow the pinout table for every connection.

1. Pull the **ENA** and **ENB** jumpers off the L298N so D5 and D6 control the motor speed.
2. Left motor to OUT1/OUT2, right motor to OUT3/OUT4.
3. Motor direction pins: IN1 to D2, IN2 to D4, IN3 to D7, IN4 to D8.
4. HC-SR04: TRIG to D11, ECHO to D12, VCC to 5V, GND to GND.
5. Servo: signal to D9, red to 5V, brown to GND.
6. Battery positive through a switch to the L298N **+12V** and the Uno **VIN**; join the battery, L298N and Uno grounds.

## 2. Power check
1. Prop the chassis so the wheels spin freely.
2. A charged 2S pack reads 7.4 to 8.4 V. Switch on and confirm the Uno power LED lights without USB.
3. Measure the Uno 5V pin: expect 4.8 to 5.1 V. If the board resets when the servo moves, the servo is browning out the 5V rail; power it from a separate 5 V supply with grounds joined.

## 3. Upload code
1. Select **Arduino Uno** in the IDE. The **Servo** library ships with it.
2. Paste the firmware and upload over USB.
3. Keep the wheels off the floor for the first run.

## 4. Tuning
1. If a wheel turns the wrong way, swap that motor's two wires on the L298N.
2. Raise or lower \`SPEED\` for your motors and surface.
3. Raise \`STOP_CM\` if the robot clips corners; lower it for tighter spaces.
4. Widen the sweep angles (30 and 150) for a better look around.

## Troubleshooting
- **Always reads 999 / never stops:** TRIG and ECHO are swapped, or the sensor is tilted up and never sees the floor-level obstacle.
- **Spins on the spot:** both side readings are under \`STOP_CM\`; raise it, or clear the area.
- **Uno resets under load:** the pack is low or the grounds are not joined.
`;

const OBSTACLE_CAR: NativeContent = {
  inputVoltage: "7.4 V nominal (2S Li-ion, 6.0-8.4 V)",
  logicLevel: "LOGIC_5V",
  powerSource: "2S 18650 pack through a switch to the L298N +12V and Uno VIN; USB only for programming",
  safetyWarnings: [
    "Charge the 2S pack with a 2S balance charger or a 2S BMS. Never use a single-cell charger such as the TP4056.",
    "Switch the pack off before changing any wiring: the L298N +12V terminal carries full battery voltage.",
    "Join the battery, L298N and Arduino grounds, or the motor and sensor signals will be erratic.",
    "Lift the wheels off the table the first time you power the motors.",
  ],
  codeSnippet: OBSTACLE_CAR_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: [],
  markdownGuide: OBSTACLE_CAR_GUIDE,
  pinoutTable: [
    { module: "L298N", pin: "ENA", targetPin: "D5 (PWM)", notes: "Left speed; remove jumper" },
    { module: "L298N", pin: "IN1 / IN2", targetPin: "D2 / D4", notes: "Left direction" },
    { module: "L298N", pin: "ENB", targetPin: "D6 (PWM)", notes: "Right speed; remove jumper" },
    { module: "L298N", pin: "IN3 / IN4", targetPin: "D7 / D8", notes: "Right direction" },
    { module: "L298N", pin: "+12V / GND", targetPin: "Battery + / common GND", notes: "7.4 V 2S pack via switch" },
    { module: "HC-SR04", pin: "TRIG / ECHO", targetPin: "D11 / D12" },
    { module: "HC-SR04", pin: "VCC / GND", targetPin: "5V / GND" },
    { module: "SG90", pin: "Signal", targetPin: "D9 (PWM)" },
    { module: "SG90", pin: "+5V / GND", targetPin: "5V / GND", notes: "Separate 5 V if the Uno resets" },
    { module: "Arduino Uno", pin: "VIN", targetPin: "Battery + (via switch)" },
  ],
};

// ---------------------------------------------------------------------------
// ESP32-CAM Wi-Fi FPV rover

const ESP32_ROVER_CODE = `// ESP32-CAM (AI-Thinker) FPV rover: live MJPEG stream + drive buttons.
// Two TT motors via an L298N. Build target: "AI Thinker ESP32-CAM".
#include "esp_camera.h"
#include <WiFi.h>

const char* SSID = "YOUR_WIFI";
const char* PASS = "YOUR_PASSWORD";

// L298N on the free HS2 SD pins (do not fit an SD card).
const int IN1 = 14, IN2 = 15, IN3 = 13, IN4 = 12;

// AI-Thinker camera pin map.
#define PWDN_GPIO_NUM 32
#define RESET_GPIO_NUM -1
#define XCLK_GPIO_NUM 0
#define SIOD_GPIO_NUM 26
#define SIOC_GPIO_NUM 27
#define Y9_GPIO_NUM 35
#define Y8_GPIO_NUM 34
#define Y7_GPIO_NUM 39
#define Y6_GPIO_NUM 36
#define Y5_GPIO_NUM 21
#define Y4_GPIO_NUM 19
#define Y3_GPIO_NUM 18
#define Y2_GPIO_NUM 5
#define VSYNC_GPIO_NUM 25
#define HREF_GPIO_NUM 23
#define PCLK_GPIO_NUM 22

WiFiServer server(80);

void stop()    { digitalWrite(IN1,0);digitalWrite(IN2,0);digitalWrite(IN3,0);digitalWrite(IN4,0); }
void forward() { digitalWrite(IN1,1);digitalWrite(IN2,0);digitalWrite(IN3,1);digitalWrite(IN4,0); }
void back()    { digitalWrite(IN1,0);digitalWrite(IN2,1);digitalWrite(IN3,0);digitalWrite(IN4,1); }
void left()    { digitalWrite(IN1,0);digitalWrite(IN2,1);digitalWrite(IN3,1);digitalWrite(IN4,0); }
void right()   { digitalWrite(IN1,1);digitalWrite(IN2,0);digitalWrite(IN3,0);digitalWrite(IN4,1); }

void startCamera() {
  camera_config_t c = {};
  c.ledc_channel = LEDC_CHANNEL_0; c.ledc_timer = LEDC_TIMER_0;
  c.pin_d0=Y2_GPIO_NUM; c.pin_d1=Y3_GPIO_NUM; c.pin_d2=Y4_GPIO_NUM; c.pin_d3=Y5_GPIO_NUM;
  c.pin_d4=Y6_GPIO_NUM; c.pin_d5=Y7_GPIO_NUM; c.pin_d6=Y8_GPIO_NUM; c.pin_d7=Y9_GPIO_NUM;
  c.pin_xclk=XCLK_GPIO_NUM; c.pin_pclk=PCLK_GPIO_NUM; c.pin_vsync=VSYNC_GPIO_NUM; c.pin_href=HREF_GPIO_NUM;
  c.pin_sccb_sda=SIOD_GPIO_NUM; c.pin_sccb_scl=SIOC_GPIO_NUM;
  c.pin_pwdn=PWDN_GPIO_NUM; c.pin_reset=RESET_GPIO_NUM;
  c.xclk_freq_hz=20000000; c.pixel_format=PIXFORMAT_JPEG;
  c.frame_size=FRAMESIZE_QVGA; c.jpeg_quality=12; c.fb_count=1;   // QVGA keeps the stream smooth
  if (esp_camera_init(&c) != ESP_OK) { Serial.println("camera init failed"); }
}

void setup() {
  Serial.begin(115200);
  int outs[] = {IN1, IN2, IN3, IN4};
  for (int p : outs) { pinMode(p, OUTPUT); } stop();

  startCamera();
  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) { delay(400); Serial.print("."); }
  Serial.print("\\nStream at http://"); Serial.println(WiFi.localIP());
  server.begin();
}

void sendPage(WiFiClient& client) {
  client.println("HTTP/1.1 200 OK");
  client.println("Content-Type: text/html\\n");
  client.println("<body style='text-align:center;font-family:sans-serif'>"
                 "<h3>RoboCraft FPV Rover</h3>"
                 "<img src='/stream' style='width:90%;max-width:400px'><br>"
                 "<p><a href='/f'>FWD</a></p>"
                 "<p><a href='/l'>LEFT</a> <a href='/s'>STOP</a> <a href='/r'>RIGHT</a></p>"
                 "<p><a href='/b'>BACK</a></p></body>");
}

void sendStream(WiFiClient& client) {
  client.println("HTTP/1.1 200 OK");
  client.println("Content-Type: multipart/x-mixed-replace; boundary=frame\\n");
  while (client.connected()) {
    camera_fb_t* fb = esp_camera_fb_get();
    if (!fb) break;
    client.printf("--frame\\r\\nContent-Type: image/jpeg\\r\\nContent-Length: %u\\r\\n\\r\\n", fb->len);
    client.write(fb->buf, fb->len);
    client.print("\\r\\n");
    esp_camera_fb_return(fb);
  }
}

void loop() {
  WiFiClient client = server.available();
  if (!client) return;
  String req = client.readStringUntil(' ');   // "GET"
  String path = client.readStringUntil(' ');   // the path
  while (client.available()) client.read();     // drain headers

  if      (path == "/stream") { sendStream(client); }
  else {
    if      (path == "/f") forward();
    else if (path == "/b") back();
    else if (path == "/l") left();
    else if (path == "/r") right();
    else if (path == "/s") stop();
    sendPage(client);
  }
  client.stop();
}
`;

const ESP32_ROVER_GUIDE = `## Overview
The ESP32-CAM hosts a tiny web page on your local Wi-Fi. The page shows the live MJPEG camera stream and has forward / back / left / right / stop links that drive two TT motors through an L298N. Open the printed IP address from any phone or laptop on the same network.

## 1. Wiring
Follow the pinout table for every connection.

1. Do **not** fit a microSD card: this build uses the SD data pins (GPIO12-15) for the motor driver.
2. L298N IN1-IN4 to GPIO14, 15, 13, 12. Left motor on OUT1/OUT2, right on OUT3/OUT4.
3. Leave the L298N ENA/ENB jumpers **on** (full speed): the ESP32-CAM has few free PWM-friendly pins.
4. Set the LM2596 buck converter to exactly **5.0 V** before connecting it, then feed the ESP32-CAM 5V pin and the L298N logic 5V.
5. The L298N motor supply (+12V) comes straight from the 2S pack. Join every ground.

## 2. Power check
1. The ESP32-CAM browns out easily. Measure the buck output under load: it must stay at 4.9 to 5.1 V while the motors run.
2. Program the board with an FTDI/USB-TTL adapter at 5 V (or 3.3 V to the 3V3 pin). GPIO0 to GND to enter flash mode, then remove that jumper and reset to run.
3. A weak stream that stutters or a board that reboots means the 5 V rail is sagging: shorten the motor-supply wires and add a 470 to 1000 uF capacitor across the buck output.

## 3. Upload code
1. In **Boards Manager** install **esp32** by Espressif. Select **AI Thinker ESP32-CAM**.
2. Set your Wi-Fi SSID and password at the top of the sketch.
3. Hold GPIO0 to GND, press reset, upload, then release GPIO0 and reset again.
4. Open the Serial Monitor at 115200 baud to read the IP address.

## 4. Tuning
1. If a motor runs backwards, swap its two OUT wires.
2. If left/right are reversed, swap the IN pin pairs in the sketch.
3. Raise \`FRAMESIZE\` to CIF or VGA for a bigger picture, but expect a lower frame rate.

## Troubleshooting
- **"camera init failed":** the board is under-powered or it is not an AI-Thinker module. Check the 5 V rail first.
- **Stream freezes when driving:** classic brown-out. Separate the logic 5 V from the motor supply and add the capacitor.
- **Cannot reach the IP:** the phone is on a different network, or the router isolates clients.
`;

const ESP32_ROVER: NativeContent = {
  inputVoltage: "7.4 V 2S pack to the motors; a 5 V buck feeds the ESP32-CAM and L298N logic",
  logicLevel: "LOGIC_3V3",
  powerSource: "2S 18650 pack; LM2596 buck set to 5.0 V for the ESP32-CAM; FTDI 5 V only for programming",
  safetyWarnings: [
    "Set the LM2596 output to 5.0 V with a multimeter BEFORE wiring it to the ESP32-CAM. Too high a voltage destroys the module.",
    "The ESP32-CAM GPIOs are 3.3 V. Do not wire 5 V signals to them.",
    "Charge the 2S pack with a 2S balance charger, never a TP4056.",
    "Add a 470-1000 uF capacitor across the 5 V rail to stop brown-out reboots when the motors start.",
    "Join every ground: battery, buck, L298N and ESP32-CAM.",
  ],
  codeSnippet: ESP32_ROVER_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["esp32 board package (includes esp_camera and WiFi)"],
  markdownGuide: ESP32_ROVER_GUIDE,
  pinoutTable: [
    { module: "L298N", pin: "IN1 / IN2", targetPin: "GPIO14 / GPIO15", notes: "Left motor" },
    { module: "L298N", pin: "IN3 / IN4", targetPin: "GPIO13 / GPIO12", notes: "Right motor" },
    { module: "L298N", pin: "ENA / ENB", targetPin: "Jumpers on", notes: "Full speed" },
    { module: "L298N", pin: "+12V / GND", targetPin: "2S pack + / common GND" },
    { module: "LM2596 out", pin: "5.0 V", targetPin: "ESP32-CAM 5V + L298N logic 5V", notes: "Set before wiring" },
    { module: "ESP32-CAM", pin: "GND", targetPin: "Common ground" },
    { module: "FTDI (programming)", pin: "U0R / U0T", targetPin: "U0T / U0R", notes: "GPIO0-GND to flash" },
  ],
};

// ---------------------------------------------------------------------------
// 4-DOF joystick robotic arm

const ARM_CODE = `// 4-DOF arm: PCA9685 drives 4 SG90 servos, two joysticks set the targets.
#include <Wire.h>
#include <Adafruit_PWMServoDriver.h>

Adafruit_PWMServoDriver pwm = Adafruit_PWMServoDriver(0x40);

const int SERVO_MIN = 150;   // ~1.0 ms pulse (0 deg) at 50 Hz
const int SERVO_MAX = 600;   // ~2.0 ms pulse (180 deg)

// Joystick 1: base + shoulder. Joystick 2: elbow + gripper.
const int J1X = A0, J1Y = A1, J2X = A2, J2Y = A3;

float angle[4] = {90, 90, 90, 90};   // base, shoulder, elbow, gripper
const float STEP = 1.2;              // degrees per loop at full deflection

void setServo(int ch, float deg) {
  deg = constrain(deg, 0, 180);
  int pulse = map((int)deg, 0, 180, SERVO_MIN, SERVO_MAX);
  pwm.setPWM(ch, 0, pulse);
}

float nudge(float current, int raw) {
  int delta = raw - 512;                 // centre of a 10-bit joystick
  if (abs(delta) < 40) return current;   // deadband
  return current + STEP * (delta / 512.0);
}

void setup() {
  Wire.begin();
  pwm.begin();
  pwm.setPWMFreq(50);                    // analog servos want 50 Hz
  for (int i = 0; i < 4; i++) setServo(i, angle[i]);
  delay(500);
}

void loop() {
  angle[0] = nudge(angle[0], analogRead(J1X));
  angle[1] = nudge(angle[1], analogRead(J1Y));
  angle[2] = nudge(angle[2], analogRead(J2X));
  angle[3] = nudge(angle[3], analogRead(J2Y));
  for (int i = 0; i < 4; i++) setServo(i, angle[i]);
  delay(20);                             // ~50 updates/s = smooth motion
}
`;

const ARM_GUIDE = `## Overview
A PCA9685 I2C driver generates clean servo pulses for all four joints, which keeps the Uno free and the motion jitter-free. Two analog joysticks nudge the joint angles up or down: push a stick and the joint moves while you hold it, so you steer the arm instead of snapping it to a position.

## 1. Wiring
Follow the pinout table for every connection.

1. PCA9685: SDA to A4, SCL to A5, VCC to the Uno 5V (logic only), GND to GND.
2. Wire the servo **power terminal block** on the PCA9685 (V+) to a separate 5 V supply, **not** the Uno 5V pin: four SG90s can pull well over 1 A.
3. Plug the servos into channels 0-3: base, shoulder, elbow, gripper.
4. Joystick 1 to A0/A1, joystick 2 to A2/A3, both powered from the Uno 5V and GND.

## 2. Power check
1. Set the LM2596 buck to **5.0 to 5.2 V** before connecting it to the PCA9685 V+ terminal.
2. Add a 1000 uF capacitor across V+ and GND at the PCA9685.
3. Confirm the Uno and the servo supply share a ground. Measure V+ under load: it should hold above 4.8 V as the arm moves.

## 3. Upload code
1. In **Library Manager** install **Adafruit PWM Servo Driver Library**. It pulls in Adafruit BusIO.
2. Select **Arduino Uno**, paste the firmware and upload.
3. All joints centre at 90 degrees on reset.

## 4. Calibration
1. If a servo buzzes at an end stop, your horn is misaligned. Power off, reseat the horn near 90 degrees and refit.
2. Tune \`SERVO_MIN\`/\`SERVO_MAX\` per servo brand so 0 and 180 degrees match the real travel; too wide a range stalls the servo and overheats it.
3. Lower \`STEP\` for finer control, raise it for faster sweeps.
4. Reverse a joint by swapping its \`SERVO_MIN\` and \`SERVO_MAX\`, or negating the \`delta\`.

## Troubleshooting
- **Arm twitches or resets the Uno:** the servos are drawing from the wrong rail. Use a separate 5 V supply for V+ and add the capacitor.
- **No motion at all:** wrong I2C address. Scan the bus; most PCA9685 boards answer at 0x40.
- **One joint drifts on its own:** the joystick is not centring. Widen the deadband.
`;

const ARM: NativeContent = {
  inputVoltage: "5 V logic (USB); servos on a separate 5 V 2 A+ supply via LM2596",
  logicLevel: "LOGIC_5V",
  powerSource: "USB or 5 V for the Uno/PCA9685 logic; LM2596 buck at 5.0-5.2 V into the PCA9685 V+ terminal for the servos",
  safetyWarnings: [
    "Never power four servos from the Uno 5V pin. Use a separate 5 V supply on the PCA9685 V+ terminal with grounds joined.",
    "Set the buck output with a multimeter before wiring it. Above 6 V damages SG90 servos.",
    "Add a 1000 uF capacitor across the servo supply to absorb current spikes.",
    "If a servo buzzes and gets hot, it is stalled against an end stop: cut power and realign the horn.",
  ],
  codeSnippet: ARM_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Adafruit PWM Servo Driver Library", "Adafruit BusIO"],
  markdownGuide: ARM_GUIDE,
  pinoutTable: [
    { module: "PCA9685", pin: "SDA / SCL", targetPin: "A4 / A5", notes: "I2C, address 0x40" },
    { module: "PCA9685", pin: "VCC / GND", targetPin: "5V / GND", notes: "Logic power from the Uno" },
    { module: "PCA9685", pin: "V+ terminal", targetPin: "Buck 5 V +", notes: "Servo power; 1000 uF cap" },
    { module: "PCA9685", pin: "CH0-CH3", targetPin: "Base / shoulder / elbow / gripper servos" },
    { module: "Joystick 1", pin: "VRx / VRy", targetPin: "A0 / A1" },
    { module: "Joystick 2", pin: "VRx / VRy", targetPin: "A2 / A3" },
    { module: "Joysticks", pin: "+5V / GND", targetPin: "5V / GND" },
  ],
};

// ---------------------------------------------------------------------------
// Self-balancing MPU6050 robot

const BALANCE_CODE = `// Two-wheel self-balancer: complementary filter + PID on the pitch angle.
// Arduino Nano, MPU6050 over I2C, two TT motors via an L298N.
#include <Wire.h>

const int MPU = 0x68;
const int ENA = 5, IN1 = 2, IN2 = 4;     // left motor
const int ENB = 6, IN3 = 7, IN4 = 8;     // right motor

// --- tune these three on your own robot ---
float Kp = 22.0, Ki = 180.0, Kd = 0.8;
float SETPOINT = 0.0;                     // upright pitch offset (deg)
// ------------------------------------------

float pitch = 0, integral = 0, lastErr = 0;
unsigned long lastUs = 0;

void motors(int speed) {
  speed = constrain(speed, -255, 255);
  bool fwd = speed >= 0;
  int mag = abs(speed);
  digitalWrite(IN1, fwd);  digitalWrite(IN2, !fwd);
  digitalWrite(IN3, fwd);  digitalWrite(IN4, !fwd);
  analogWrite(ENA, mag);   analogWrite(ENB, mag);
}

void readImu(float& accAngle, float& gyroRate) {
  Wire.beginTransmission(MPU); Wire.write(0x3B); Wire.endTransmission(false);
  Wire.requestFrom(MPU, 14, true);
  int16_t ax = Wire.read()<<8 | Wire.read();
  int16_t ay = Wire.read()<<8 | Wire.read();
  int16_t az = Wire.read()<<8 | Wire.read();
  Wire.read(); Wire.read();                // skip temperature
  int16_t gx = Wire.read()<<8 | Wire.read();
  (void)(Wire.read()<<8 | Wire.read());     // gy
  (void)(Wire.read()<<8 | Wire.read());     // gz
  accAngle = atan2((float)ay, (float)az) * 57.2958;   // deg from accel
  gyroRate = gx / 131.0;                               // deg/s at +/-250 dps
}

void setup() {
  int outs[] = {ENA, IN1, IN2, ENB, IN3, IN4};
  for (int p : outs) pinMode(p, OUTPUT);
  Wire.begin();
  Wire.beginTransmission(MPU); Wire.write(0x6B); Wire.write(0); Wire.endTransmission();  // wake
  lastUs = micros();
}

void loop() {
  float accAngle, gyroRate;
  readImu(accAngle, gyroRate);

  unsigned long now = micros();
  float dt = (now - lastUs) / 1e6; lastUs = now;

  // Complementary filter: trust the gyro short-term, the accel long-term.
  pitch = 0.98 * (pitch + gyroRate * dt) + 0.02 * accAngle;

  float err = SETPOINT - pitch;
  integral += err * dt;
  integral = constrain(integral, -2, 2);           // anti-windup
  float derivative = (err - lastErr) / dt; lastErr = err;
  float output = Kp * err + Ki * integral + Kd * derivative;

  if (abs(pitch) > 45) { motors(0); integral = 0; }  // fallen over: cut power
  else motors((int)output);
}
`;

const BALANCE_GUIDE = `## Overview
The MPU6050 reports acceleration and rotation. A complementary filter fuses them into a stable pitch angle, and a PID loop drives both wheels forward or back to keep that angle at zero. This is a tuning project: the hardware is simple, but you earn the balance by adjusting three gains.

## 1. Wiring
Follow the pinout table for every connection.

1. MPU6050: SDA to A4, SCL to A5, VCC to 5V, GND to GND. Mount it low and rigid, with its axes aligned to the robot.
2. L298N: remove the ENA/ENB jumpers; IN1/IN2 to D2/D4, ENA to D5, IN3/IN4 to D7/D8, ENB to D6.
3. Both motors face the same way; wire them so a positive speed drives the robot forward.
4. 2S pack through a switch to the L298N +12V and the Nano VIN; join all grounds.

## 2. Power check
1. Hold the robot upright by hand, wheels off the ground, before trusting the loop.
2. Confirm a charged 2S pack (7.4 to 8.4 V) and a steady 5 V on the Nano.
3. The motors must have enough torque and the battery must sit high up: a top-heavy robot is far easier to balance.

## 3. Upload code
1. Select **Arduino Nano** (and the correct **ATmega328P (Old Bootloader)** processor if the upload fails).
2. No external libraries are needed; the sketch talks to the MPU6050 directly.
3. Upload, then open the Serial plotter if you add a print of \`pitch\` to watch it.

## 4. Tuning (the real work)
1. Find \`SETPOINT\`: hold the robot at its true balance point and note the resting pitch; set \`SETPOINT\` to that.
2. Set \`Ki\` and \`Kd\` to 0. Raise \`Kp\` until the robot reacts briskly to a push but starts to oscillate, then back off slightly.
3. Raise \`Kd\` to damp the oscillation.
4. Raise \`Ki\` last to stop slow drift. Too much \`Ki\` causes a slow wobble.
5. If it drives off in one direction, your \`SETPOINT\` is slightly wrong.

## Troubleshooting
- **Runs away instantly:** the motor direction is inverted relative to the lean. Swap one motor's wires, or negate \`output\`.
- **Violent shaking:** \`Kp\` or \`Kd\` is too high, or the MPU6050 is mounted loosely.
- **Never quite settles:** add a little \`Ki\`, and make sure the loop runs fast (keep Serial prints light).
`;

const BALANCE: NativeContent = {
  inputVoltage: "7.4 V nominal (2S Li-ion, 6.0-8.4 V)",
  logicLevel: "LOGIC_5V",
  powerSource: "2S 18650 pack through a switch to the L298N +12V and Nano VIN",
  safetyWarnings: [
    "Charge the 2S pack with a 2S balance charger, never a single-cell TP4056.",
    "Test with the wheels off the ground and a hand on the robot until the gains are tuned: an untuned PID can throw the robot off a table.",
    "Switch the pack off before rewiring; the L298N +12V terminal is at full battery voltage.",
    "Join the battery, L298N and Nano grounds or the IMU readings will be noisy.",
  ],
  codeSnippet: BALANCE_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: [],
  markdownGuide: BALANCE_GUIDE,
  pinoutTable: [
    { module: "MPU6050", pin: "SDA / SCL", targetPin: "A4 / A5", notes: "I2C, address 0x68" },
    { module: "MPU6050", pin: "VCC / GND", targetPin: "5V / GND" },
    { module: "L298N", pin: "ENA / IN1 / IN2", targetPin: "D5 / D2 / D4", notes: "Left; remove ENA jumper" },
    { module: "L298N", pin: "ENB / IN3 / IN4", targetPin: "D6 / D7 / D8", notes: "Right; remove ENB jumper" },
    { module: "L298N", pin: "+12V / GND", targetPin: "2S pack + / common GND" },
    { module: "Arduino Nano", pin: "VIN", targetPin: "2S pack + (via switch)" },
    { module: "OLED (optional)", pin: "SDA / SCL", targetPin: "A4 / A5", notes: "Shares the I2C bus, 0x3C" },
  ],
};

// ---------------------------------------------------------------------------
// Bluetooth RC car (HC-05)

const BT_CAR_CODE = `// Bluetooth RC car: single-character commands from a phone serial app.
// HC-05 on SoftwareSerial so the USB serial stays free for debugging.
#include <SoftwareSerial.h>

SoftwareSerial bt(10, 11);     // RX from HC-05 TX (D10), TX to HC-05 RX via divider (D11)

const int ENA = 5, IN1 = 7, IN2 = 8;    // left
const int ENB = 6, IN3 = 2, IN4 = 4;    // right
const int BUZZER = 3, HEADLIGHT = A0;

const int SPEED = 200;

void drive(int l, int r) {
  digitalWrite(IN1, l >= 0); digitalWrite(IN2, l < 0);
  digitalWrite(IN3, r >= 0); digitalWrite(IN4, r < 0);
  analogWrite(ENA, abs(l)); analogWrite(ENB, abs(r));
}

void setup() {
  int outs[] = {ENA, IN1, IN2, ENB, IN3, IN4, BUZZER, HEADLIGHT};
  for (int p : outs) pinMode(p, OUTPUT);
  bt.begin(9600);              // HC-05 default baud
  Serial.begin(9600);
}

void loop() {
  if (!bt.available()) return;
  char c = bt.read();
  switch (c) {
    case 'F': drive(SPEED, SPEED);   break;
    case 'B': drive(-SPEED, -SPEED); break;
    case 'L': drive(-SPEED, SPEED);  break;
    case 'R': drive(SPEED, -SPEED);  break;
    case 'S': drive(0, 0);           break;
    case 'H': digitalWrite(BUZZER, HIGH); delay(150); digitalWrite(BUZZER, LOW); break;
    case 'W': digitalWrite(HEADLIGHT, HIGH); break;
    case 'w': digitalWrite(HEADLIGHT, LOW);  break;
  }
}
`;

const BT_CAR_GUIDE = `## Overview
An HC-05 Bluetooth module pairs with your phone and appears as a serial port. A free "Bluetooth RC / serial" Android app sends a single letter per button, and the Uno drives the motors to match: F forward, B back, L/R turn, S stop, H horn, W/w headlights.

## 1. Wiring
Follow the pinout table for every connection.

1. **HC-05 level shift:** the module's RX pin is 3.3 V. Feed D11 to HC-05 RX through a divider (1 kO in series, 2 kO to GND) or two equal resistors. Wire HC-05 TX straight to D10.
2. HC-05 VCC to 5V, GND to GND.
3. L298N: remove ENA/ENB jumpers; ENA to D5, IN1/IN2 to D7/D8, ENB to D6, IN3/IN4 to D2/D4.
4. Buzzer to D3, headlight LEDs (with a 220 O resistor) to A0.
5. 2S pack to the L298N +12V and Uno VIN; join all grounds.

## 2. Power check
1. The HC-05 LED blinks fast when unpaired, slow once connected.
2. Confirm 5 V on the Uno and a charged pack before driving.
3. If the HC-05 drops out when the motors start, the 5 V rail is sagging: steady it with a capacitor or a separate regulator.

## 3. Upload code
1. **Unplug D10/D11 while uploading** or the upload may fail; reconnect afterwards.
2. Select **Arduino Uno**, upload the sketch (9600 baud matches the HC-05 default).
3. Pair the HC-05 in your phone's Bluetooth settings (PIN 1234 or 0000), then open the RC app and connect.

## 4. Tuning
1. Match the app's button letters to the \`switch\` cases, or edit the cases to fit your app.
2. Adjust \`SPEED\`; some apps also send a 0-9 speed digit you can map with \`map()\`.
3. If a side turns the wrong way, swap that motor's OUT wires.

## Troubleshooting
- **Upload fails:** D0/D1 are clear but SoftwareSerial on D10/D11 can still interfere; disconnect the HC-05 during upload.
- **Pairs but no movement:** your app sends different characters. Open the USB Serial Monitor and watch what arrives.
- **Garbled characters:** baud mismatch. The HC-05 is 9600 by default unless you changed it with AT commands.
`;

const BT_CAR: NativeContent = {
  inputVoltage: "7.4 V nominal (2S Li-ion, 6.0-8.4 V)",
  logicLevel: "LOGIC_5V",
  powerSource: "2S 18650 pack through a switch to the L298N +12V and Uno VIN",
  safetyWarnings: [
    "The HC-05 RX pin is 3.3 V. Drop the Uno's D11 output with a resistor divider or you will slowly damage the module.",
    "Charge the 2S pack with a 2S balance charger, never a TP4056.",
    "Disconnect the HC-05 serial pins while uploading code.",
    "Add a 220 O resistor in series with the headlight LEDs.",
  ],
  codeSnippet: BT_CAR_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["SoftwareSerial (bundled with the Arduino IDE)"],
  markdownGuide: BT_CAR_GUIDE,
  pinoutTable: [
    { module: "HC-05", pin: "TX", targetPin: "D10", notes: "To Uno RX (SoftwareSerial)" },
    { module: "HC-05", pin: "RX", targetPin: "D11 via divider", notes: "3.3 V logic; use a divider" },
    { module: "HC-05", pin: "VCC / GND", targetPin: "5V / GND" },
    { module: "L298N", pin: "ENA / IN1 / IN2", targetPin: "D5 / D7 / D8", notes: "Left; remove ENA jumper" },
    { module: "L298N", pin: "ENB / IN3 / IN4", targetPin: "D6 / D2 / D4", notes: "Right; remove ENB jumper" },
    { module: "Buzzer", pin: "+", targetPin: "D3" },
    { module: "Headlight LEDs", pin: "+", targetPin: "A0", notes: "220 O series resistor" },
  ],
};

// ---------------------------------------------------------------------------
// RP2040 maze solver (MicroPython)

const MAZE_CODE = `# Left-hand-rule maze solver on a Raspberry Pi Pico (MicroPython).
# Two HC-SR04 (front + right) and a left-side IR sensor steer two TT motors.
from machine import Pin, PWM, time_pulse_us
import time

# --- motors via L298N ---
IN1, IN2 = Pin(2, Pin.OUT), Pin(3, Pin.OUT)   # left
IN3, IN4 = Pin(4, Pin.OUT), Pin(5, Pin.OUT)   # right
ENA, ENB = PWM(Pin(6)), PWM(Pin(7))
ENA.freq(1000); ENB.freq(1000)

SPEED = 35000        # 0-65535 duty

def drive(l, r):
    IN1.value(l >= 0); IN2.value(l < 0)
    IN3.value(r >= 0); IN4.value(r < 0)
    ENA.duty_u16(abs(l)); ENB.duty_u16(abs(r))

# --- ultrasonic sensors (ECHO through a 5V->3V3 divider!) ---
def make_sonar(trig_pin, echo_pin):
    trig = Pin(trig_pin, Pin.OUT); echo = Pin(echo_pin, Pin.IN)
    def read_cm():
        trig.low(); time.sleep_us(2)
        trig.high(); time.sleep_us(10); trig.low()
        us = time_pulse_us(echo, 1, 30000)
        return 999 if us < 0 else us / 58
    return read_cm

front = make_sonar(10, 11)
right = make_sonar(12, 13)
left_ir = Pin(14, Pin.IN)       # 1 = wall close on the left

WALL = 15      # cm: closer than this counts as a wall

def turn_left():
    drive(-SPEED, SPEED); time.sleep_ms(350); drive(0, 0)

def turn_right():
    drive(SPEED, -SPEED); time.sleep_ms(350); drive(0, 0)

while True:
    # Left-hand rule: keep a wall on the left; turn left whenever you can.
    if left_ir.value() == 0:          # opening on the left
        turn_left()
        drive(SPEED, SPEED); time.sleep_ms(250)
    elif front() > WALL:              # clear ahead
        drive(SPEED, SPEED)
    elif right() > WALL:              # blocked ahead, open right
        turn_right()
    else:                             # dead end
        drive(-SPEED, SPEED); time.sleep_ms(650)
    time.sleep_ms(20)
`;

const MAZE_GUIDE = `## Overview
The classic wall-follower: keep your left hand on the wall and you will walk any simply-connected maze. A left-side IR sensor watches for an opening, a front HC-SR04 watches for walls ahead and a right HC-SR04 is the fallback. MicroPython makes the logic easy to read and change.

## 1. Wiring
Follow the pinout table for every connection.

1. **Pico is 3.3 V and not 5 V tolerant.** Each HC-SR04 ECHO must go through a divider (1 kO series, 2 kO to GND) before reaching a Pico GPIO. TRIG can be driven directly.
2. L298N: remove the ENA/ENB jumpers; IN1-IN4 to GP2-GP5, ENA to GP6, ENB to GP7.
3. Front sonar: TRIG GP10, ECHO GP11 (via divider). Right sonar: TRIG GP12, ECHO GP13 (via divider).
4. Left IR sensor OUT to GP14; power it from 3V3.
5. 2S pack to the L298N +12V; a buck or the L298N's onboard 5 V regulator feeds the Pico VSYS. Join all grounds.

## 2. Power check
1. Power the Pico from VSYS (not the USB 5 V while the battery is connected). Confirm 3.3 V on 3V3(OUT).
2. Measure each ECHO divider output: it must peak at about 3.3 V, never 5 V.
3. Check the motors spin the right way with a quick test before running the maze loop.

## 3. Upload code
1. Flash MicroPython to the Pico (hold BOOTSEL, drag the UF2), then open **Thonny**.
2. Save this script as \`main.py\` on the Pico so it runs on power-up.
3. Run it from Thonny first with the robot on blocks to watch the logic.

## 4. Calibration
1. Set \`WALL\` to match your maze wall height and sensor mounting.
2. Tune the \`time.sleep_ms\` turn durations so a 90-degree turn really is 90 degrees on your floor.
3. Adjust \`SPEED\`; slower is more reliable for a first run.

## Troubleshooting
- **Pico resets or acts erratically:** you fed 5 V into a GPIO. Recheck the ECHO dividers immediately.
- **Turns are too long or short:** tune the turn \`sleep_ms\` values; they depend on battery level and surface.
- **Never turns:** the IR sensor polarity may be inverted; swap the \`== 0\` test.
`;

const MAZE: NativeContent = {
  inputVoltage: "7.4 V 2S pack to the motors; Pico on 3.3 V from VSYS",
  logicLevel: "LOGIC_3V3",
  powerSource: "2S 18650 pack to the L298N +12V; the L298N 5 V regulator or a buck feeds the Pico VSYS",
  safetyWarnings: [
    "The Pico is NOT 5 V tolerant. Every HC-SR04 ECHO line must pass through a 5 V to 3.3 V divider before a GPIO.",
    "Charge the 2S pack with a 2S balance charger, never a TP4056.",
    "Do not power the Pico from USB and the battery at the same time unless you understand VSYS/VBUS back-feed.",
    "Join every ground: battery, L298N, sensors and Pico.",
  ],
  codeSnippet: MAZE_CODE,
  codeLanguage: "MICROPYTHON",
  requiredLibraries: ["MicroPython firmware for RP2040 (machine module is built in)"],
  markdownGuide: MAZE_GUIDE,
  pinoutTable: [
    { module: "L298N", pin: "IN1-IN4", targetPin: "GP2 / GP3 / GP4 / GP5" },
    { module: "L298N", pin: "ENA / ENB", targetPin: "GP6 / GP7", notes: "PWM; remove jumpers" },
    { module: "Front HC-SR04", pin: "TRIG / ECHO", targetPin: "GP10 / GP11", notes: "ECHO via divider" },
    { module: "Right HC-SR04", pin: "TRIG / ECHO", targetPin: "GP12 / GP13", notes: "ECHO via divider" },
    { module: "IR sensor (left)", pin: "OUT", targetPin: "GP14", notes: "Power from 3V3" },
    { module: "Pico", pin: "VSYS / GND", targetPin: "5 V reg / common GND" },
  ],
};

// ---------------------------------------------------------------------------
// NEMA 17 pen plotter (GRBL)

const PLOTTER_CODE = `; This machine runs GRBL firmware on the Uno, not an Arduino sketch.
; Flash a GRBL build that supports a servo pen-lift (GRBL 1.1 + servo mod,
; or grblHAL). Then send these settings once from a G-code sender
; (Universal Gcode Sender, bCNC) over USB at 115200 baud:

$100=80      ; X steps/mm  (200 steps * 16 microsteps / (20T * 2mm GT2) = 80)
$101=80      ; Y steps/mm
$110=3000    ; X max rate mm/min
$111=3000    ; Y max rate mm/min
$120=30      ; X acceleration mm/s^2
$121=30      ; Y acceleration
$30=180      ; max spindle/servo value = pen up
$31=0        ; min = pen down

; --- a tiny test square, 40 mm, drawn once ---
G21 G90      ; mm, absolute
M3 S180      ; pen UP
G0 X0 Y0
M3 S0        ; pen DOWN
G1 X40 Y0 F1500
G1 X40 Y40
G1 X0 Y40
G1 X0 Y0
M3 S180      ; pen UP
G0 X0 Y0
`;

const PLOTTER_GUIDE = `## Overview
A 2-axis Cartesian plotter: two NEMA 17 steppers move a pen carriage in X and Y while an SG90 lifts the pen between strokes. Instead of a custom sketch the Uno runs **GRBL**, the standard open-source G-code interpreter, so any G-code sender and any SVG-to-G-code tool will drive it.

## 1. Wiring
Follow the pinout table. The easiest wiring is a **CNC Shield v3** stacked on the Uno, which breaks out the A4988 sockets and the end-stop and servo pins for you.

1. Fit the two A4988 drivers in the X and Y sockets. Match the motor coil pairs (test with a multimeter: the two wires that resist turning the shaft by hand are one coil).
2. Set the A4988 current limit (Vref) **before** fitting motors.
3. Fit microstepping jumpers for 1/16 (all three MS pins high) to match \`$100=80\`.
4. The pen servo signal goes to the shield's **Z+ / D11** servo pin (GRBL servo builds use D11); power it from 5 V.
5. A 12 V supply feeds the shield motor voltage; the Uno is powered over USB.

## 2. Power check
1. Set each A4988 Vref with a multimeter (probe between the trimmer and GND). For typical NEMA 17s aim for about 0.5 to 0.7 V; start low.
2. Power the 12 V supply, then USB. The motors should hold position (they resist being turned) with no grinding.
3. A driver or motor that gets too hot to touch means the Vref is too high: turn it down.

## 3. Flash GRBL and send G-code
1. Flash a **GRBL servo-pen** build to the Uno (via Xloader or the Arduino IDE using the GRBL source with the servo option enabled).
2. Open a G-code sender at 115200 baud and paste the \`$\` settings above once; they are saved to EEPROM.
3. Jog X and Y a known distance and measure: adjust \`$100\`/\`$101\` if the travel is off.
4. Send the test square. Then generate G-code from an SVG with a tool such as Inkscape's plotter extension.

## 4. Calibration
1. If a drawing is stretched, your steps/mm is wrong for that axis: measured_mm / commanded_mm scales \`$100\`.
2. Tune \`$30\`/\`$31\` so the pen just touches the paper when down and clears it when up.
3. Lower the feed rate \`F\` for neater lines on a wobbly frame.

## Troubleshooting
- **A motor only vibrates:** a coil pair is wired wrong, or the Vref is too low.
- **Pen does not lift:** the servo build is not active, or the servo is on the wrong pin for your GRBL version.
- **Skipped steps / lost position:** feed rate or acceleration too high, or Vref too low.
`;

const PLOTTER: NativeContent = {
  inputVoltage: "12 V for the stepper drivers; 5 V for the pen servo; Uno over USB",
  logicLevel: "LOGIC_5V",
  powerSource: "12 V 2-3 A supply to the CNC shield motor input; USB to the Uno; servo from the shield 5 V",
  safetyWarnings: [
    "Set the A4988 Vref current limit BEFORE fitting the motors, and never remove a driver while the 12 V supply is on: it can destroy the A4988.",
    "Insert the A4988 drivers the right way round (match the potentiometer/EN pin to the silkscreen). Backwards kills them instantly.",
    "Steppers and drivers run warm; keep fingers and loose clothing clear of the moving carriage.",
    "Use a current-limited 12 V supply and double-check polarity.",
  ],
  codeSnippet: PLOTTER_CODE,
  requiredLibraries: ["GRBL firmware (servo-pen build)", "A G-code sender such as Universal Gcode Sender"],
  markdownGuide: PLOTTER_GUIDE,
  pinoutTable: [
    { module: "A4988 X", pin: "STEP / DIR", targetPin: "D2 / D5", notes: "GRBL default (CNC shield)" },
    { module: "A4988 Y", pin: "STEP / DIR", targetPin: "D3 / D6", notes: "GRBL default" },
    { module: "A4988", pin: "EN", targetPin: "D8", notes: "Shared enable" },
    { module: "A4988", pin: "MS1-MS3", targetPin: "All high", notes: "1/16 microstepping" },
    { module: "SG90 pen", pin: "Signal", targetPin: "D11 (Z+ servo)", notes: "GRBL servo build" },
    { module: "CNC shield", pin: "12V / GND", targetPin: "12 V supply", notes: "Motor power only" },
  ],
};

// ---------------------------------------------------------------------------
// Pan-tilt joystick gimbal

const PANTILT_CODE = `// Pan-tilt gimbal: one joystick aims two SG90 servos, with smoothing.
#include <Servo.h>

Servo pan, tilt;
const int JOY_X = A0, JOY_Y = A1, BTN = 2;   // joystick axes + push switch
const int LASER = 7;

float panAngle = 90, tiltAngle = 90;
const float MAX_STEP = 2.0;     // deg per loop at full deflection
bool laserOn = false;

float step(float current, int raw) {
  int d = raw - 512;
  if (abs(d) < 60) return current;          // generous deadband = no drift
  return constrain(current + MAX_STEP * (d / 512.0), 0, 180);
}

void setup() {
  pan.attach(9);
  tilt.attach(10);
  pinMode(BTN, INPUT_PULLUP);
  pinMode(LASER, OUTPUT);
  pan.write(panAngle); tilt.write(tiltAngle);
}

void loop() {
  panAngle  = step(panAngle,  analogRead(JOY_X));
  tiltAngle = step(tiltAngle, analogRead(JOY_Y));
  pan.write((int)panAngle);
  tilt.write((int)tiltAngle);

  static bool lastBtn = HIGH;
  bool btn = digitalRead(BTN);
  if (lastBtn == HIGH && btn == LOW) {       // press toggles the laser/LED
    laserOn = !laserOn;
    digitalWrite(LASER, laserOn);
  }
  lastBtn = btn;
  delay(20);
}
`;

const PANTILT_GUIDE = `## Overview
A two-servo cradle aims a camera, sensor or laser pointer. One analog joystick controls both axes: push to pan and tilt while you hold it, so the mount glides instead of snapping. A large deadband and per-loop stepping remove the jitter that plagues simple "map the joystick straight to the angle" sketches. The joystick button toggles a laser/LED.

## 1. Wiring
Follow the pinout table for every connection.

1. Pan servo signal to D9, tilt servo signal to D10.
2. Joystick VRx to A0, VRy to A1, SW to D2 (uses the internal pull-up), +5V and GND to the Uno.
3. Laser module or LED (with a 220 O resistor) to D7.
4. Power both servos from 5 V. If you use a USB power bank for a standalone build, a 470 uF capacitor across the servo 5 V steadies them.

## 2. Power check
1. Two SG90s are light, but they can still dip the 5 V rail when both move: add the capacitor if the Uno resets.
2. Confirm 5 V at the servo connector while moving both axes.

## 3. Upload code
1. Select **Arduino Uno**. The **Servo** library ships with the IDE.
2. Paste and upload. Both servos centre at 90 degrees on reset.

## 4. Calibration
1. If an axis moves the wrong way, swap the servo's mechanical mounting or negate its \`d\`.
2. Widen the deadband if the mount drifts when the stick is centred; narrow \`MAX_STEP\` for finer aim.
3. Set the mechanical limits so the servos never fight an end stop.

## Troubleshooting
- **Mount creeps on its own:** the joystick does not rest at 512; widen the deadband or read the resting value and subtract it.
- **Jittery servos:** add the 470 uF capacitor, keep servo wires short.
- **Button does nothing:** SW is wired to the wrong pin, or there is no common ground with the joystick.
`;

const PANTILT: NativeContent = {
  inputVoltage: "5 V (USB or 5 V 1 A supply)",
  logicLevel: "LOGIC_5V",
  powerSource: "USB from a computer or a 5 V power bank; 470 uF across the servo 5 V",
  safetyWarnings: [
    "If you fit a real laser diode, never aim it at eyes and use a low-power (<1 mW, Class 2) module. A bright LED is the safe classroom choice.",
    "Two SG90s can still brown out a laptop USB port; add a 470 uF capacitor across the servo supply.",
    "Add a 220 O series resistor for an LED.",
    "Do not hold the servo horns while they move.",
  ],
  codeSnippet: PANTILT_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Servo (bundled with the Arduino IDE)"],
  markdownGuide: PANTILT_GUIDE,
  pinoutTable: [
    { module: "SG90 pan", pin: "Signal", targetPin: "D9 (PWM)" },
    { module: "SG90 tilt", pin: "Signal", targetPin: "D10 (PWM)" },
    { module: "Servos", pin: "+5V / GND", targetPin: "5V / GND", notes: "470 uF across the rail" },
    { module: "Joystick", pin: "VRx / VRy", targetPin: "A0 / A1" },
    { module: "Joystick", pin: "SW", targetPin: "D2", notes: "INPUT_PULLUP" },
    { module: "Laser / LED", pin: "+", targetPin: "D7", notes: "220 O resistor for an LED" },
  ],
};

// ---------------------------------------------------------------------------
// Dual-LDR solar tracker

const SOLAR_CODE = `// Single-axis solar tracker: two LDRs steer a servo toward the brighter side.
#include <Servo.h>

Servo tracker;
const int LDR_L = A0, LDR_R = A1;
const int SERVO_PIN = 9;

int angle = 90;
const int DEADBAND = 40;    // ignore small differences = no hunting
const int SETTLE = 60;      // ms between steps

void setup() {
  tracker.attach(SERVO_PIN);
  tracker.write(angle);
  delay(500);
}

void loop() {
  int left = analogRead(LDR_L);
  int right = analogRead(LDR_R);
  int diff = left - right;

  if (abs(diff) > DEADBAND) {
    // Higher reading = brighter (LDR on top of the divider to 5V).
    if (diff > 0 && angle < 180) angle++;   // brighter on the left: rotate left
    else if (diff < 0 && angle > 0) angle--;
    tracker.write(angle);
  }
  delay(SETTLE);
}
`;

const SOLAR_GUIDE = `## Overview
Two light-dependent resistors sit on either side of a small divider wall on the servo mount. When one sees more light than the other, the servo rotates toward it until both read the same, which points the panel at the brightest part of the sky. A deadband stops the mount from hunting back and forth at midday.

## 1. Wiring
Follow the pinout table for every connection.

1. Build two voltage dividers: 5V -> LDR -> analog pin -> 10 kO -> GND. Left LDR to A0, right LDR to A1.
2. Mount the two LDRs on the panel with a small fin between them so each is shaded at a different angle.
3. Servo signal to D9, red to 5V, brown to GND.
4. For a desktop demo the Uno runs from USB; a small panel can trickle-charge a separate battery but must not feed the Uno 5V directly.

## 2. Power check
1. In the Serial Monitor (add prints of \`left\`/\`right\`), cover each LDR in turn and confirm the readings swing a few hundred counts.
2. Confirm the servo centres and moves without buzzing.

## 3. Upload code
1. Select **Arduino Uno**; the **Servo** library ships with the IDE.
2. Paste and upload.

## 4. Calibration
1. If the mount turns **away** from the light, swap the A0 and A1 wires (or swap the servo direction).
2. Raise \`DEADBAND\` if the mount jitters in steady light; lower it for a more eager tracker.
3. Match the two LDRs: if one reads higher in equal light, add a small offset in code or pick a matched pair.
4. Raise \`SETTLE\` to slow the motion.

## Troubleshooting
- **Always drives to one end:** one divider is open or shorted, or the fin does not shade the LDRs differently. Check both readings.
- **Constant hunting:** deadband too small, or the LDRs see reflections; shield them.
- **No response:** the 10 kO resistors are missing, so the analog pins float.
`;

const SOLAR: NativeContent = {
  inputVoltage: "5 V (USB)",
  logicLevel: "LOGIC_5V",
  powerSource: "USB from a computer or a 5 V adapter; any demo panel charges a separate cell, not the Uno directly",
  safetyWarnings: [
    "Do not wire a solar panel straight to the Uno 5V pin. Panel voltage swings with sunlight and can exceed 5 V; use a regulator or a charge controller.",
    "Each LDR needs its fixed divider resistor (about 10 kO); without it the analog pin floats.",
    "Keep the servo clear of the panel's edges so it never jams at an end stop.",
  ],
  codeSnippet: SOLAR_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Servo (bundled with the Arduino IDE)"],
  markdownGuide: SOLAR_GUIDE,
  pinoutTable: [
    { module: "LDR left", pin: "Divider tap", targetPin: "A0", notes: "5V-LDR-A0-10kO-GND" },
    { module: "LDR right", pin: "Divider tap", targetPin: "A1", notes: "5V-LDR-A1-10kO-GND" },
    { module: "SG90", pin: "Signal", targetPin: "D9 (PWM)" },
    { module: "SG90", pin: "+5V / GND", targetPin: "5V / GND" },
  ],
};

// ---------------------------------------------------------------------------
// Hexapod tripod-gait walker

const HEXAPOD_CODE = `// Simple tripod-gait hexapod: ESP32 + PCA9685 driving 6 MG996R servos,
// one per leg. Tripod A (legs 0,2,4) and tripod B (1,3,5) alternate.
#include <Wire.h>
#include <Adafruit_PWMServoDriver.h>

Adafruit_PWMServoDriver pwm = Adafruit_PWMServoDriver(0x40);

const int SERVO_MIN = 150, SERVO_MAX = 600;     // 50 Hz pulse counts
const int LEG_CH[6] = {0, 1, 2, 3, 4, 5};       // PCA9685 channels per leg
const int STANCE = 90;                          // neutral angle
const int SWING  = 35;                          // forward/back swing amplitude
const int STEP_MS = 180;

void legAngle(int leg, int deg) {
  deg = constrain(deg, 0, 180);
  pwm.setPWM(LEG_CH[leg], 0, map(deg, 0, 180, SERVO_MIN, SERVO_MAX));
}

void setTripod(const int* legs, int deg) {
  for (int i = 0; i < 3; i++) legAngle(legs[i], deg);
}

void setup() {
  Wire.begin(21, 22);        // ESP32 default I2C
  pwm.begin();
  pwm.setPWMFreq(50);
  for (int i = 0; i < 6; i++) legAngle(i, STANCE);
  delay(600);
}

void loop() {
  const int A[3] = {0, 2, 4};
  const int B[3] = {1, 3, 5};

  // Push with tripod B while tripod A swings forward, then swap.
  setTripod(A, STANCE + SWING);     // A legs reach forward
  setTripod(B, STANCE - SWING);     // B legs push the body forward
  delay(STEP_MS);

  setTripod(A, STANCE - SWING);     // A pushes
  setTripod(B, STANCE + SWING);     // B reaches
  delay(STEP_MS);
}
`;

const HEXAPOD_GUIDE = `## Overview
Six MG996R servos, one per leg, driven by a PCA9685 from an ESP32. The gait is the classic **alternating tripod**: legs 0, 2, 4 form one tripod and 1, 3, 5 the other. One tripod pushes the body forward while the other swings ahead, then they swap. This single-servo-per-leg version teaches the gait timing; add a lift servo per leg later for a true walking hexapod.

## 1. Wiring
Follow the pinout table for every connection.

1. PCA9685: SDA to GPIO21, SCL to GPIO22, VCC to ESP32 3V3 (logic only), GND to GND.
2. Plug the six MG996R servos into channels 0-5, numbered around the body.
3. **Power the servos from the V+ terminal**, fed by an LM2596 buck set to 5.5 to 6.0 V, from the 2S pack. Six MG996Rs can pull several amps; use thick wire and a big capacitor (1000 uF+) across V+.
4. Join the ESP32, buck and PCA9685 grounds.

## 2. Power check
1. MG996R servos are strong and hungry. Size the buck for at least 5 A and measure V+ under load: it must stay above 5 V while legs move.
2. Power the logic (ESP32) first, then the servo rail, so the servos do not slam to a random position with no signal.
3. If the ESP32 browns out, the servo rail is dragging the shared ground; separate the logic supply (USB) from the servo supply, grounds joined.

## 3. Upload code
1. Install the **esp32** board package and **Adafruit PWM Servo Driver Library**. Select **ESP32 Dev Module**.
2. Paste and upload. All legs centre at 90 degrees first.

## 4. Calibration (do this on a stand)
1. With the body on a stand, run the sketch and note which legs are reversed. Flip a leg by swapping its \`+ SWING\`/\`- SWING\` or remounting the horn.
2. Set each leg's neutral by trimming the horn position so all six touch down level at \`STANCE\`.
3. Tune \`SWING\` and \`STEP_MS\`: smaller swing and longer step is slower but far more stable.

## Troubleshooting
- **Servos jitter or the ESP32 resets:** servo rail sag. Bigger buck, bigger capacitor, grounds joined.
- **Walks in a circle:** one tripod is mistimed or a leg is reversed.
- **A servo buzzes and heats up:** it is stalled at an end stop; realign the horn and check \`SERVO_MIN\`/\`SERVO_MAX\`.
`;

const HEXAPOD: NativeContent = {
  inputVoltage: "7.4 V 2S pack; LM2596 buck at 5.5-6.0 V for the MG996R servos; ESP32 on 3.3 V (USB logic)",
  logicLevel: "LOGIC_3V3",
  powerSource: "2S 18650 pack through a 5 A+ LM2596 buck to the PCA9685 V+; ESP32 logic from USB or 3V3",
  safetyWarnings: [
    "Six MG996R servos can draw several amps. Use a buck rated for 5 A or more and thick power wire, or it will overheat.",
    "Set the buck output (5.5 to 6.0 V) with a multimeter before wiring it to the servos.",
    "Add a 1000 uF+ capacitor across the servo V+ rail to stop brown-out resets.",
    "Charge the 2S pack with a 2S balance charger, never a TP4056.",
    "Keep fingers clear of the legs; MG996R servos have enough torque to pinch.",
  ],
  codeSnippet: HEXAPOD_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Adafruit PWM Servo Driver Library", "Adafruit BusIO"],
  markdownGuide: HEXAPOD_GUIDE,
  pinoutTable: [
    { module: "PCA9685", pin: "SDA / SCL", targetPin: "GPIO21 / GPIO22", notes: "I2C 0x40" },
    { module: "PCA9685", pin: "VCC / GND", targetPin: "3V3 / GND", notes: "Logic from ESP32" },
    { module: "PCA9685", pin: "V+ terminal", targetPin: "Buck 5.5-6.0 V", notes: "Servo power; 1000 uF cap" },
    { module: "PCA9685", pin: "CH0-CH5", targetPin: "Legs 0-5 (MG996R)" },
    { module: "LM2596", pin: "IN", targetPin: "2S pack +", notes: "5 A+ rating" },
  ],
};

// ---------------------------------------------------------------------------

export const ROBOTICS_NATIVE: Record<string, NativeContent> = {
  "obstacle-avoiding-ultrasonic-car": OBSTACLE_CAR,
  "esp32-cam-wifi-remote-rover": ESP32_ROVER,
  "4dof-robotic-arm-pca9685": ARM,
  "self-balancing-robot-mpu6050": BALANCE,
  "bluetooth-rc-car-hc05": BT_CAR,
  "pico-maze-solver-robot": MAZE,
  "nema17-cnc-pen-plotter": PLOTTER,
  "pan-tilt-laser-turret": PANTILT,
  "solar-tracker-dual-ldr": SOLAR,
  "hexapod-gait-controller": HEXAPOD,
};
