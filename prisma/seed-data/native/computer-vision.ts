// Native (on-site) build content for the COMPUTER VISION catalogue: original
// firmware, guides, pinouts and power notes by RoboCraft. Source sites are
// credited as idea inspiration only.

import type { NativeContent } from "../native-content";

// AI-Thinker ESP32-CAM camera pin map, reused by several builds below.
const CAM_PINS = `// AI-Thinker ESP32-CAM pin map.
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
#define PCLK_GPIO_NUM 22`;

// ---------------------------------------------------------------------------
// ESP32-CAM video doorbell

const DOORBELL_CODE = `// Wi-Fi video doorbell: a button captures a photo, rings a buzzer, and sends
// the snapshot to Telegram. Build target: "AI Thinker ESP32-CAM".
#include "esp_camera.h"
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <UniversalTelegramBot.h>

${CAM_PINS}

const char* SSID = "YOUR_WIFI";
const char* PASS = "YOUR_PASSWORD";
const char* BOT_TOKEN = "YOUR_TELEGRAM_BOT_TOKEN";
const char* CHAT_ID  = "YOUR_CHAT_ID";

const int BUTTON = 13;   // to GND
const int BUZZER = 12;

WiFiClientSecure clientTCP;
UniversalTelegramBot bot(BOT_TOKEN, clientTCP);

bool startCamera() {
  camera_config_t c = {};
  c.ledc_channel = LEDC_CHANNEL_0; c.ledc_timer = LEDC_TIMER_0;
  c.pin_d0=Y2_GPIO_NUM; c.pin_d1=Y3_GPIO_NUM; c.pin_d2=Y4_GPIO_NUM; c.pin_d3=Y5_GPIO_NUM;
  c.pin_d4=Y6_GPIO_NUM; c.pin_d5=Y7_GPIO_NUM; c.pin_d6=Y8_GPIO_NUM; c.pin_d7=Y9_GPIO_NUM;
  c.pin_xclk=XCLK_GPIO_NUM; c.pin_pclk=PCLK_GPIO_NUM; c.pin_vsync=VSYNC_GPIO_NUM; c.pin_href=HREF_GPIO_NUM;
  c.pin_sccb_sda=SIOD_GPIO_NUM; c.pin_sccb_scl=SIOC_GPIO_NUM;
  c.pin_pwdn=PWDN_GPIO_NUM; c.pin_reset=RESET_GPIO_NUM;
  c.xclk_freq_hz=20000000; c.pixel_format=PIXFORMAT_JPEG;
  c.frame_size=FRAMESIZE_SVGA; c.jpeg_quality=12; c.fb_count=1;
  return esp_camera_init(&c) == ESP_OK;
}

void ring()  { for (int i=0;i<3;i++){digitalWrite(BUZZER,HIGH);delay(200);digitalWrite(BUZZER,LOW);delay(150);} }

void sendPhoto() {
  camera_fb_t* fb = esp_camera_fb_get();
  if (!fb) return;
  bot.sendPhotoByBinary(CHAT_ID, "image/jpeg", fb->len,
    [fb](uint8_t* out, size_t idx, size_t maxLen, size_t* got) {
      size_t n = min(maxLen, fb->len - idx);
      memcpy(out, fb->buf + idx, n); *got = n; return n;
    }, nullptr);
  esp_camera_fb_return(fb);
}

void setup() {
  Serial.begin(115200);
  pinMode(BUTTON, INPUT_PULLUP); pinMode(BUZZER, OUTPUT);
  if (!startCamera()) { Serial.println("camera init failed"); }
  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) delay(400);
  clientTCP.setInsecure();   // skip cert check for the Telegram API
}

void loop() {
  if (digitalRead(BUTTON) == LOW) {
    ring();
    sendPhoto();
    bot.sendMessage(CHAT_ID, "Someone is at the door", "");
    delay(2000);             // debounce one press
  }
}
`;

const DOORBELL_GUIDE = `## Overview
Press the button and the ESP32-CAM grabs a photo, sounds a local buzzer, and pushes the snapshot to your phone through a Telegram bot. A practical first camera project that covers image capture and a cloud notification.

## 1. Wiring
Follow the pinout table for every connection.

1. Button between **GPIO13** and GND. Buzzer to **GPIO12**.
2. Feed the ESP32-CAM 5V pin from an **LM2596 set to exactly 5.0 V**; the camera browns out on a weak supply.
3. Program with an FTDI/USB-TTL adapter: GPIO0 to GND to enter flash mode, remove and reset to run.

## 2. Power check
1. Measure the 5 V rail under load: it must hold 4.9 to 5.1 V. Add a 470-1000 uF capacitor.
2. A failed capture or a reboot on button press is a brown-out, not a code bug.

## 3. Upload code
1. Install the **esp32** board package; select **AI Thinker ESP32-CAM**.
2. Install **UniversalTelegramBot** and **ArduinoJson**.
3. Make a bot with @BotFather, get the token, and get your chat ID from @myidbot. Set them plus Wi-Fi, then upload.

## 4. Calibration
1. Lower \`FRAMESIZE\` to VGA if sends are slow or memory runs out.
2. Add a short cooldown so one press is not sent twice.

## Troubleshooting
- **"camera init failed":** under-powered rail, or not an AI-Thinker board.
- **No Telegram message:** wrong token/chat ID, or \`setInsecure()\` missing.
- **Reboots on press:** brown-out; fix the 5 V supply and capacitor.
`;

const DOORBELL: NativeContent = {
  inputVoltage: "5 V from an LM2596 buck set to 5.0 V; FTDI 5 V for programming",
  logicLevel: "LOGIC_3V3",
  powerSource: "A clean 5 V supply (LM2596 at 5.0 V) with a 470-1000 uF capacitor across the rail",
  safetyWarnings: [
    "Set the LM2596 output to 5.0 V with a multimeter before wiring the ESP32-CAM.",
    "ESP32-CAM GPIOs are 3.3 V; do not feed 5 V signals to them.",
    "Keep your Wi-Fi and bot token out of shared code.",
    "Add a 470-1000 uF capacitor across the 5 V to prevent brown-out reboots.",
  ],
  codeSnippet: DOORBELL_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["esp32 board package (esp_camera)", "UniversalTelegramBot", "ArduinoJson"],
  markdownGuide: DOORBELL_GUIDE,
  pinoutTable: [
    { module: "Button", pin: "One side", targetPin: "GPIO13", notes: "INPUT_PULLUP to GND" },
    { module: "Buzzer", pin: "+", targetPin: "GPIO12" },
    { module: "LM2596 out", pin: "5.0 V", targetPin: "ESP32-CAM 5V", notes: "470-1000 uF cap" },
    { module: "FTDI", pin: "U0R / U0T", targetPin: "U0T / U0R", notes: "GPIO0-GND to flash" },
  ],
};

// ---------------------------------------------------------------------------
// PIR security camera (deep sleep)

const SECURITY_CAM_CODE = `// Motion security cam: PIR wakes the ESP32-CAM from deep sleep, it captures
// a frame, sends it to Telegram, then sleeps again. "AI Thinker ESP32-CAM".
#include "esp_camera.h"
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <UniversalTelegramBot.h>

${CAM_PINS}

const char* SSID = "YOUR_WIFI";
const char* PASS = "YOUR_PASSWORD";
const char* BOT_TOKEN = "YOUR_TELEGRAM_BOT_TOKEN";
const char* CHAT_ID  = "YOUR_CHAT_ID";

#define PIR_PIN GPIO_NUM_13     // HC-SR501 OUT; RTC-capable wake pin

WiFiClientSecure clientTCP;
UniversalTelegramBot bot(BOT_TOKEN, clientTCP);

bool startCamera() {
  camera_config_t c = {};
  c.ledc_channel = LEDC_CHANNEL_0; c.ledc_timer = LEDC_TIMER_0;
  c.pin_d0=Y2_GPIO_NUM; c.pin_d1=Y3_GPIO_NUM; c.pin_d2=Y4_GPIO_NUM; c.pin_d3=Y5_GPIO_NUM;
  c.pin_d4=Y6_GPIO_NUM; c.pin_d5=Y7_GPIO_NUM; c.pin_d6=Y8_GPIO_NUM; c.pin_d7=Y9_GPIO_NUM;
  c.pin_xclk=XCLK_GPIO_NUM; c.pin_pclk=PCLK_GPIO_NUM; c.pin_vsync=VSYNC_GPIO_NUM; c.pin_href=HREF_GPIO_NUM;
  c.pin_sccb_sda=SIOD_GPIO_NUM; c.pin_sccb_scl=SIOC_GPIO_NUM;
  c.pin_pwdn=PWDN_GPIO_NUM; c.pin_reset=RESET_GPIO_NUM;
  c.xclk_freq_hz=20000000; c.pixel_format=PIXFORMAT_JPEG;
  c.frame_size=FRAMESIZE_SVGA; c.jpeg_quality=12; c.fb_count=1;
  return esp_camera_init(&c) == ESP_OK;
}

void sendPhoto() {
  camera_fb_t* fb = esp_camera_fb_get();
  if (!fb) return;
  bot.sendPhotoByBinary(CHAT_ID, "image/jpeg", fb->len,
    [fb](uint8_t* out, size_t idx, size_t maxLen, size_t* got) {
      size_t n = min(maxLen, fb->len - idx);
      memcpy(out, fb->buf + idx, n); *got = n; return n;
    }, nullptr);
  esp_camera_fb_return(fb);
}

void setup() {
  Serial.begin(115200);
  if (esp_sleep_get_wakeup_cause() == ESP_SLEEP_WAKEUP_EXT0) {
    if (startCamera()) {
      WiFi.begin(SSID, PASS);
      unsigned long t0 = millis();
      while (WiFi.status() != WL_CONNECTED && millis() - t0 < 8000) delay(300);
      clientTCP.setInsecure();
      // let the sensor settle for a sharp frame, then send
      camera_fb_t* warm = esp_camera_fb_get(); esp_camera_fb_return(warm);
      sendPhoto();
    }
  }
  esp_sleep_enable_ext0_wakeup(PIR_PIN, 1);   // wake when PIR OUT goes HIGH
  esp_deep_sleep_start();
}

void loop() {}   // never reached
`;

const SECURITY_CAM_GUIDE = `## Overview
A battery-friendly watcher. The ESP32-CAM sleeps until the PIR sees motion, then wakes, snaps a frame, sends it to Telegram, and drops straight back to sleep. Everything runs once per wake in \`setup()\`.

## 1. Wiring
Follow the pinout table for every connection.

1. PIR OUT to **GPIO13** (an RTC-capable pin that can wake deep sleep). PIR VCC to 5V, GND to GND.
2. Power the ESP32-CAM from a clean 5 V (buck at 5.0 V), capacitor across the rail.
3. Program with an FTDI adapter, GPIO0 to GND for flash mode.

## 2. Power check
1. The HC-SR501 regulates to 3.3 V on its OUT pin, safe for the wake input.
2. The DevKit-style boards still draw a few mA in deep sleep; for long battery life use a module without the USB chip.

## 3. Upload code
1. Install **esp32**, **UniversalTelegramBot**, **ArduinoJson**. Select AI Thinker ESP32-CAM.
2. Set Wi-Fi and bot credentials, upload, remove GPIO0 jumper, reset.

## 4. Calibration
1. Set the HC-SR501 to retriggering (H) and tune its time trimmer down.
2. The first frame after wake can be dark; the code throws one frame away before sending.

## Troubleshooting
- **Never wakes:** PIR not on an RTC pin, or ext0 polarity wrong (should be HIGH wake).
- **Dark/blurry photo:** add a longer settle delay before the captured frame.
- **No send:** Wi-Fi took too long; raise the connect timeout.
`;

const SECURITY_CAM: NativeContent = {
  inputVoltage: "5 V (buck at 5.0 V); optional 18650 via TP4056 for a battery build",
  logicLevel: "LOGIC_3V3",
  powerSource: "Clean 5 V with a capacitor; a bare module for true low-power deep sleep",
  safetyWarnings: [
    "Set the buck to 5.0 V before wiring the ESP32-CAM.",
    "A TP4056 charges one 3.7 V cell only.",
    "Only photograph your own space; respect others' privacy and local law.",
    "Keep Wi-Fi and bot credentials private.",
  ],
  codeSnippet: SECURITY_CAM_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["esp32 board package (esp_camera)", "UniversalTelegramBot", "ArduinoJson"],
  markdownGuide: SECURITY_CAM_GUIDE,
  pinoutTable: [
    { module: "HC-SR501 PIR", pin: "OUT", targetPin: "GPIO13", notes: "RTC wake pin, ext0 HIGH" },
    { module: "HC-SR501 PIR", pin: "VCC / GND", targetPin: "5V / GND" },
    { module: "LM2596 out", pin: "5.0 V", targetPin: "ESP32-CAM 5V", notes: "470-1000 uF cap" },
  ],
};

// ---------------------------------------------------------------------------
// Face-recognition lock

const FACE_LOCK_CODE = `// Face-recognition lock: start from the Arduino "CameraWebServer" example
// (File > Examples > ESP32 > Camera > CameraWebServer) with an AI-Thinker board.
// Enable face detection + recognition in that example, then add the relay below.
//
// In app_httpd.cpp, where a face is recognised (the "run_face_recognition"
// path that prints the matched id), pulse the relay:

const int RELAY_PIN = 12;      // active-LOW relay -> 12 V solenoid supply

void unlockDoor() {
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, LOW);     // energise solenoid
  delay(3000);
  digitalWrite(RELAY_PIN, HIGH);    // lock again
}

// ... inside the recognition result handler, replace the LED/flash line with:
//     if (face_id >= 0) { unlockDoor(); }
//
// Enrol faces from the web UI the example serves: open the ESP32-CAM IP,
// turn on "Face Detection" then "Face Recognition", and press "Enroll Face".
`;

const FACE_LOCK_GUIDE = `## Overview
On-device face recognition driving a 12 V solenoid lock. Rather than re-implement a face pipeline, you start from Espressif's **CameraWebServer** example, which already streams video and has face detection, enrolment and recognition built in, then add a few lines so a recognised face pulses the relay that unlocks the door.

Face recognition is heavy: it needs the ESP32-CAM's PSRAM and works best at close range in good light. Treat it as a learning demo, not a security-grade lock.

## 1. Wiring
Follow the pinout table for every connection.

1. Relay IN to **GPIO12**, VCC to 5V. Wire the **12 V solenoid on the relay's NO/COM** from its own 12 V supply, with a flyback diode across the solenoid.
2. Power the ESP32-CAM from a clean 5 V (buck at 5.0 V) with a capacitor across the rail.
3. Program via FTDI, GPIO0 to GND for flash mode.

## 2. Power check
1. The solenoid inrush is large; keep it on its own supply and share only ground.
2. Confirm a steady 5 V on the camera while the relay fires.

## 3. Build the firmware
1. Install the **esp32** board package (a 1.0.x core still ships the face-recognition example). Open **File > Examples > ESP32 > Camera > CameraWebServer**.
2. Select the **CAMERA_MODEL_AI_THINKER** define, set your Wi-Fi, and confirm it streams.
3. Add \`unlockDoor()\` and call it from the recognition handler as shown in the code note.
4. Upload, open the IP, enable Face Detection then Recognition, and enrol your face.

## 4. Calibration
1. Enrol each face a few times in even light for a reliable match.
2. Keep the unlock pulse short; widen it only if the solenoid is slow.

## Troubleshooting
- **No face options in the web UI:** your core is too new; use a 1.0.x esp32 core that still includes the recognition example, or an ESP-IDF build.
- **False unlocks:** recognition is not secure; add a second factor (a keypad or RFID) for anything real.
- **Reboots:** brown-out; fix the 5 V supply.
`;

const FACE_LOCK: NativeContent = {
  inputVoltage: "5 V (buck at 5.0 V) for the ESP32-CAM; 12 V for the solenoid",
  logicLevel: "LOGIC_3V3",
  powerSource: "Clean 5 V for the camera; a dedicated 12 V supply for the solenoid, grounds joined",
  safetyWarnings: [
    "This is a demo, not a secure lock. Never make it the only lock on a real door, and keep a mechanical override.",
    "Put a flyback diode across the solenoid and give it its own 12 V supply.",
    "Set the camera buck to 5.0 V before wiring.",
    "Store and enrol faces responsibly; respect privacy and consent.",
  ],
  codeSnippet: FACE_LOCK_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["esp32 board package 1.0.x (CameraWebServer example with face recognition)"],
  markdownGuide: FACE_LOCK_GUIDE,
  pinoutTable: [
    { module: "Relay", pin: "IN", targetPin: "GPIO12", notes: "Active-LOW; solenoid on NO/COM" },
    { module: "Solenoid", pin: "12 V", targetPin: "Own 12 V supply", notes: "Flyback diode across it" },
    { module: "LM2596 out", pin: "5.0 V", targetPin: "ESP32-CAM 5V", notes: "470-1000 uF cap" },
  ],
};

// ---------------------------------------------------------------------------
// ESP32-S3 TinyML object detector

const TINYML_CODE = `// TinyML image classifier on an ESP32-S3 with a camera, results on an OLED.
// Train and export an "Arduino library" from Edge Impulse, add it to the IDE,
// then include its generated header (name ends in _inferencing.h).
#include <your-project_inferencing.h>
#include <eloquent_esp32cam.h>          // camera helper for the S3 module
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

using namespace eloq;
Adafruit_SSD1306 oled(128, 64, &Wire, -1);

void setup() {
  Serial.begin(115200);
  Wire.begin(41, 42);                   // adjust SDA/SCL to your S3 board
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  oled.setTextColor(SSD1306_WHITE);

  camera.pinout.xiao();                 // or .freenove(), per your board
  camera.resolution.square();
  camera.quality.high();
  if (!camera.begin().isOk()) Serial.println(camera.exception.toString());
}

void loop() {
  if (!camera.capture().isOk()) return;

  // Run the Edge Impulse classifier on the captured frame.
  signal_t signal;
  ei::image::processing::get_signal_from_frame(&camera, &signal);  // helper
  ei_impulse_result_t result;
  if (run_classifier(&signal, &result, false) != EI_IMPULSE_OK) return;

  int best = 0;
  for (int i = 1; i < EI_CLASSIFIER_LABEL_COUNT; i++)
    if (result.classification[i].value > result.classification[best].value) best = i;

  oled.clearDisplay();
  oled.setTextSize(1); oled.setCursor(0, 0); oled.println("Detected:");
  oled.setTextSize(2); oled.setCursor(0, 20);
  oled.println(ei_classifier_inferencing_categories[best]);
  oled.setTextSize(1); oled.setCursor(0, 50);
  oled.print("conf "); oled.print(result.classification[best].value * 100, 0); oled.println("%");
  oled.display();
  delay(200);
}
`;

const TINYML_GUIDE = `## Overview
Run a small image-classification model **on the ESP32-S3 itself**, no cloud. You collect images and train in Edge Impulse (free), export the model as an Arduino library, and the board shows the top class and its confidence on an OLED. The S3 has the RAM and speed that make this practical.

This guide gives the on-device inference skeleton. The model header (\`your-project_inferencing.h\`) comes from your own Edge Impulse project; the exact camera helper call depends on your S3 camera board.

## 1. Wiring
Follow the pinout table for every connection.

1. Use an ESP32-S3 board with a camera (XIAO ESP32S3 Sense, or a Freenove S3-WROOM CAM).
2. OLED on I2C: SDA/SCL to the S3's I2C pins (GPIO41/42 on many boards; check yours), VCC 3V3, GND.
3. Optional button for capture-on-demand.

## 2. Power check
1. Power over USB; the S3 and camera are 3.3 V parts.
2. Inference uses PSRAM; enable it in the board menu ("OPI PSRAM" or "PSRAM: enabled").

## 3. Train and build
1. In **Edge Impulse**, create a project, capture images per class, train an image model, and **Deploy > Arduino library**.
2. Add the downloaded .zip via **Sketch > Include Library > Add .ZIP Library**, and \`#include\` its header.
3. Install **Adafruit SSD1306**/**GFX** and the camera helper for your board; set the right pin and pinout calls, then upload.

## 4. Calibration
1. More varied training images = fewer false classes. Include a "background/none" class.
2. Set a confidence floor and show "unsure" below it.

## Troubleshooting
- **Out of memory / won't boot:** enable PSRAM in the board menu.
- **Header not found:** the Edge Impulse library is not added, or the include name is wrong.
- **Always one class:** too little or unbalanced training data; retrain.
`;

const TINYML: NativeContent = {
  inputVoltage: "5 V USB; ESP32-S3 and camera at 3.3 V",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB from a computer; enable PSRAM in the board menu",
  safetyWarnings: [
    "Enable PSRAM for the S3 or inference will crash at boot.",
    "The S3 and camera are 3.3 V; power the OLED from 3V3.",
    "Confirm your board's camera pinout and I2C pins; they vary by manufacturer.",
  ],
  codeSnippet: TINYML_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Your Edge Impulse Arduino library (_inferencing.h)", "camera helper for your S3 board", "Adafruit SSD1306", "Adafruit GFX"],
  markdownGuide: TINYML_GUIDE,
  pinoutTable: [
    { module: "OLED", pin: "SDA / SCL", targetPin: "GPIO41 / GPIO42", notes: "Check your S3 board; 0x3C" },
    { module: "OLED", pin: "VCC / GND", targetPin: "3V3 / GND" },
    { module: "Button (optional)", pin: "One side", targetPin: "A free GPIO", notes: "INPUT_PULLUP to GND" },
  ],
};

// ---------------------------------------------------------------------------
// Wi-Fi pan-tilt camera turret

const GIMBAL_CODE = `// Wi-Fi pan-tilt camera: MJPEG stream + two sliders aim two SG90 servos.
// Servos driven by LEDC (hardware PWM). "AI Thinker ESP32-CAM".
#include "esp_camera.h"
#include <WiFi.h>

${CAM_PINS}

const char* SSID = "YOUR_WIFI";
const char* PASS = "YOUR_PASSWORD";

const int PAN_PIN = 12, TILT_PIN = 13;
const int PAN_CH = 2, TILT_CH = 3;          // LEDC channels (0/1 used by camera)
WiFiServer server(80);

void writeServo(int ch, int deg) {
  // 50 Hz, 16-bit: 0.5 ms..2.5 ms => duty counts for 0..180 deg
  int us = map(deg, 0, 180, 500, 2500);
  int duty = (int)((us / 20000.0) * 65535);
  ledcWrite(ch, duty);
}

bool startCamera() {
  camera_config_t c = {};
  c.ledc_channel = LEDC_CHANNEL_0; c.ledc_timer = LEDC_TIMER_0;
  c.pin_d0=Y2_GPIO_NUM; c.pin_d1=Y3_GPIO_NUM; c.pin_d2=Y4_GPIO_NUM; c.pin_d3=Y5_GPIO_NUM;
  c.pin_d4=Y6_GPIO_NUM; c.pin_d5=Y7_GPIO_NUM; c.pin_d6=Y8_GPIO_NUM; c.pin_d7=Y9_GPIO_NUM;
  c.pin_xclk=XCLK_GPIO_NUM; c.pin_pclk=PCLK_GPIO_NUM; c.pin_vsync=VSYNC_GPIO_NUM; c.pin_href=HREF_GPIO_NUM;
  c.pin_sccb_sda=SIOD_GPIO_NUM; c.pin_sccb_scl=SIOC_GPIO_NUM;
  c.pin_pwdn=PWDN_GPIO_NUM; c.pin_reset=RESET_GPIO_NUM;
  c.xclk_freq_hz=20000000; c.pixel_format=PIXFORMAT_JPEG;
  c.frame_size=FRAMESIZE_QVGA; c.jpeg_quality=12; c.fb_count=1;
  return esp_camera_init(&c) == ESP_OK;
}

void setup() {
  Serial.begin(115200);
  ledcSetup(PAN_CH, 50, 16);  ledcAttachPin(PAN_PIN, PAN_CH);
  ledcSetup(TILT_CH, 50, 16); ledcAttachPin(TILT_PIN, TILT_CH);
  writeServo(PAN_CH, 90); writeServo(TILT_CH, 90);
  startCamera();
  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) delay(400);
  Serial.print("Turret at http://"); Serial.println(WiFi.localIP());
  server.begin();
}

void streamTo(WiFiClient& client) {
  client.println("HTTP/1.1 200 OK");
  client.println("Content-Type: multipart/x-mixed-replace; boundary=frame\\n");
  while (client.connected()) {
    camera_fb_t* fb = esp_camera_fb_get(); if (!fb) break;
    client.printf("--frame\\r\\nContent-Type: image/jpeg\\r\\nContent-Length: %u\\r\\n\\r\\n", fb->len);
    client.write(fb->buf, fb->len); client.print("\\r\\n");
    esp_camera_fb_return(fb);
  }
}

void page(WiFiClient& client) {
  client.println("HTTP/1.1 200 OK");
  client.println("Content-Type: text/html\\n");
  client.print("<body style='text-align:center;font-family:sans-serif'>"
    "<h3>Pan-Tilt Turret</h3><img src='/stream' style='width:90%;max-width:400px'><br>"
    "Pan <input type=range min=0 max=180 value=90 onchange=\\"fetch('/pan?v='+this.value)\\"><br>"
    "Tilt <input type=range min=0 max=180 value=90 onchange=\\"fetch('/tilt?v='+this.value)\\"></body>");
}

void loop() {
  WiFiClient client = server.available();
  if (!client) return;
  client.readStringUntil(' ');                 // GET
  String path = client.readStringUntil(' ');
  while (client.available()) client.read();

  if (path.startsWith("/stream")) streamTo(client);
  else {
    int q = path.indexOf("v=");
    if (path.startsWith("/pan") && q > 0)  writeServo(PAN_CH,  path.substring(q + 2).toInt());
    if (path.startsWith("/tilt") && q > 0) writeServo(TILT_CH, path.substring(q + 2).toInt());
    page(client);
  }
  client.stop();
}
`;

const GIMBAL_GUIDE = `## Overview
An ESP32-CAM on a two-servo pan-tilt mount. A web page shows the live stream with two sliders that aim the camera left/right and up/down. The servos run on the ESP32's hardware PWM (LEDC), leaving the camera untouched.

## 1. Wiring
Follow the pinout table for every connection.

1. Pan servo signal to **GPIO12**, tilt servo signal to **GPIO13**.
2. Power **both servos and the ESP32-CAM from an LM2596 at 5.0 V**, with a 470-1000 uF capacitor. Join all grounds.
3. Program with FTDI, GPIO0 to GND for flash mode.

## 2. Power check
1. Servos plus camera stress the 5 V rail; measure it while panning (must stay near 5 V).
2. If the stream stutters when a servo moves, the rail is sagging: bigger capacitor or a stronger buck.

## 3. Upload code
1. Install **esp32**; select AI Thinker ESP32-CAM.
2. Set Wi-Fi, upload, open the printed IP, and drag the sliders.

## 4. Calibration
1. Adjust the 500-2500 us range in \`writeServo\` to match your servos' real travel.
2. Set mechanical limits so the servos never jam at an end stop.

## Troubleshooting
- **Servos jitter / camera reboots:** brown-out; separate rails or add capacitance.
- **Sliders do nothing:** the \`/pan\` and \`/tilt\` paths are not parsed; check the serial log.
- **No stream:** camera init failed from a weak supply.
`;

const GIMBAL: NativeContent = {
  inputVoltage: "5 V (LM2596 at 5.0 V) shared by the camera and both servos",
  logicLevel: "LOGIC_3V3",
  powerSource: "LM2596 buck at 5.0 V with a 470-1000 uF capacitor; grounds joined",
  safetyWarnings: [
    "Set the buck to 5.0 V before wiring.",
    "ESP32-CAM GPIOs are 3.3 V; servo signals from GPIO12/13 are fine, but do not feed 5 V into any GPIO.",
    "Add a large capacitor across the 5 V to stop servo-induced brown-outs.",
    "Keep credentials private.",
  ],
  codeSnippet: GIMBAL_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["esp32 board package (esp_camera, LEDC)"],
  markdownGuide: GIMBAL_GUIDE,
  pinoutTable: [
    { module: "Pan servo", pin: "Signal", targetPin: "GPIO12", notes: "LEDC channel 2" },
    { module: "Tilt servo", pin: "Signal", targetPin: "GPIO13", notes: "LEDC channel 3" },
    { module: "Servos + camera", pin: "5 V / GND", targetPin: "Buck 5.0 V / common GND", notes: "470-1000 uF cap" },
  ],
};

// ---------------------------------------------------------------------------

export const COMPUTER_VISION_NATIVE: Record<string, NativeContent> = {
  "esp32-cam-face-doorbell": DOORBELL,
  "esp32-cam-pir-security-cam": SECURITY_CAM,
  "esp32-cam-face-recognition-lock": FACE_LOCK,
  "esp32-s3-edge-object-detector": TINYML,
  "pan-tilt-camera-gimbal-cam": GIMBAL,
};
