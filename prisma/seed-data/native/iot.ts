// Native (on-site) build content for the IOT & SENSOR NETWORKS catalogue:
// original firmware, step-by-step guides, pinouts and power notes written by
// RoboCraft. Source sites are credited as idea inspiration only.

import type { NativeContent } from "../native-content";

// ---------------------------------------------------------------------------
// Smart plant automated irrigation

const IRRIGATION_CODE = `// Soil-moisture irrigation: ESP32 reads a soil probe and pulses a pump
// through a relay when the soil goes dry. Optional OLED shows the status.
const int SOIL_PIN = 34;      // ADC1 input-only pin (safe with Wi-Fi)
const int RELAY_PIN = 26;     // active-LOW relay module

// Calibrate these two with your own probe (see the guide).
const int DRY_RAW = 3200;     // raw ADC in dry air/soil
const int WET_RAW = 1300;     // raw ADC in a glass of water

const int DRY_PCT = 35;       // water when below this %
const int WET_PCT = 60;       // stop once this % is reached
const unsigned long PUMP_MS = 4000;       // one watering pulse
const unsigned long COOLDOWN_MS = 60000;  // wait before checking again

int moisturePct() {
  int raw = analogRead(SOIL_PIN);
  int pct = map(raw, DRY_RAW, WET_RAW, 0, 100);
  return constrain(pct, 0, 100);
}

void pump(bool on) { digitalWrite(RELAY_PIN, on ? LOW : HIGH); }  // active-LOW

void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PIN, OUTPUT);
  pump(false);
  analogReadResolution(12);   // 0-4095
}

void loop() {
  int pct = moisturePct();
  Serial.printf("Soil: %d%%\\n", pct);

  if (pct < DRY_PCT) {
    Serial.println("Dry -> watering");
    pump(true);
    unsigned long start = millis();
    while (millis() - start < PUMP_MS && moisturePct() < WET_PCT) delay(100);
    pump(false);
    delay(COOLDOWN_MS);       // let the water soak in before re-checking
  }
  delay(2000);
}
`;

const IRRIGATION_GUIDE = `## Overview
A soil-moisture probe reads how wet the pot is. When it drops below a threshold the ESP32 closes a relay for a short pulse to run a small 5 V pump, then waits for the water to soak in before checking again. A cooldown stops it from flooding the plant.

## 1. Wiring
Follow the pinout table for every connection.

1. Soil probe: VCC to 3V3, GND to GND, AO to **GPIO34** (an input-only ADC1 pin that keeps working while Wi-Fi is on).
2. Relay module: VCC to **5V (VIN)**, GND to GND, IN to GPIO26. Most blue relay boards are **active-LOW**.
3. Pump: wire it on the relay's **switched (NO/COM)** contacts with its **own** 5 V supply, never from the ESP32.
4. Optional OLED: SDA to GPIO21, SCL to GPIO22.

## 2. Power check
1. The pump can pull 200-500 mA and causes voltage dips. Give it a separate 5 V supply; share only the ground with the ESP32.
2. Confirm 3.3 V on the probe and that the relay clicks when GPIO26 goes LOW.
3. Add a flyback diode across a DC pump's terminals if the relay contacts arc.

## 3. Upload code
1. Install the **esp32** board package; select **ESP32 Dev Module**.
2. Paste the firmware and upload. Open Serial at 115200 to watch the moisture percentage.

## 4. Calibration (do this first)
1. Hold the probe in dry air and note the raw value: that is \`DRY_RAW\`. Dip it in water and note \`WET_RAW\`. Add a Serial print of \`analogRead(SOIL_PIN)\` to read them.
2. Set \`DRY_PCT\`/\`WET_PCT\` for your plant.
3. Keep \`PUMP_MS\` short and the cooldown long until you know how far one pulse wets the soil.

## Troubleshooting
- **Pump never stops / runs on boot:** your relay is active-HIGH; invert the \`pump()\` logic.
- **Readings stuck at 0 or 100:** the probe is on an ADC2 pin (blocked while Wi-Fi runs) or \`DRY_RAW\`/\`WET_RAW\` are wrong.
- **ESP32 resets when the pump starts:** the pump is sharing the ESP32 supply; give it its own.
`;

const IRRIGATION: NativeContent = {
  inputVoltage: "5 V USB for the ESP32; the pump needs its own 5 V supply",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB or 5 V adapter for the ESP32/relay logic; a separate 5 V supply for the pump, grounds joined",
  safetyWarnings: [
    "Never run the pump from the ESP32 5V/3V3. Use a separate 5 V supply switched by the relay, with grounds joined.",
    "Keep all mains and wet parts apart. Use a low-voltage DC pump only; this is not a mains project.",
    "A resistive soil probe corrodes fast; a capacitive probe lasts far longer. Power it only while reading if you use the resistive type.",
    "Add a flyback diode across a DC pump to protect the relay contacts.",
  ],
  codeSnippet: IRRIGATION_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["esp32 board package"],
  markdownGuide: IRRIGATION_GUIDE,
  pinoutTable: [
    { module: "Soil probe", pin: "AO", targetPin: "GPIO34", notes: "ADC1, input-only" },
    { module: "Soil probe", pin: "VCC / GND", targetPin: "3V3 / GND" },
    { module: "Relay", pin: "IN", targetPin: "GPIO26", notes: "Active-LOW on most boards" },
    { module: "Relay", pin: "VCC / GND", targetPin: "5V (VIN) / GND" },
    { module: "Pump", pin: "NO / COM", targetPin: "Separate 5 V supply", notes: "Flyback diode across the pump" },
    { module: "OLED (optional)", pin: "SDA / SCL", targetPin: "GPIO21 / GPIO22", notes: "0x3C" },
  ],
};

// ---------------------------------------------------------------------------
// ESP8266 weather station

const WEATHER_CODE = `// ESP8266 weather station: local DHT11 + OpenWeatherMap forecast on an OLED.
#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClient.h>
#include <ArduinoJson.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <DHT.h>

const char* SSID = "YOUR_WIFI";
const char* PASS = "YOUR_PASSWORD";
const char* OWM_KEY = "YOUR_OPENWEATHERMAP_KEY";
const char* CITY = "Karachi,PK";

#define DHTPIN D5
#define DHTTYPE DHT11
DHT dht(DHTPIN, DHTTYPE);
Adafruit_SSD1306 oled(128, 64, &Wire, -1);

unsigned long lastFetch = 0;
float outTemp = 0; String outDesc = "--";

void fetchForecast() {
  if (WiFi.status() != WL_CONNECTED) return;
  WiFiClient client; HTTPClient http;
  String url = String("http://api.openweathermap.org/data/2.5/weather?q=") +
               CITY + "&units=metric&appid=" + OWM_KEY;
  http.begin(client, url);
  if (http.GET() == 200) {
    StaticJsonDocument<1024> doc;
    if (!deserializeJson(doc, http.getString())) {
      outTemp = doc["main"]["temp"] | 0.0;
      outDesc = (const char*)(doc["weather"][0]["main"] | "--");
    }
  }
  http.end();
}

void setup() {
  Serial.begin(115200);
  dht.begin();
  Wire.begin(D2, D1);                 // SDA=D2(GPIO4), SCL=D1(GPIO5)
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  oled.setTextColor(SSD1306_WHITE);
  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) { delay(400); Serial.print("."); }
  fetchForecast();
}

void loop() {
  if (millis() - lastFetch > 600000UL) { fetchForecast(); lastFetch = millis(); }  // every 10 min

  float t = dht.readTemperature();
  float h = dht.readHumidity();

  oled.clearDisplay();
  oled.setTextSize(1); oled.setCursor(0, 0);
  oled.println("Indoor");
  oled.setTextSize(2); oled.setCursor(0, 12);
  oled.print(t, 1); oled.print("C ");
  oled.setTextSize(1); oled.setCursor(0, 34);
  oled.print("Humidity "); oled.print(h, 0); oled.println("%");
  oled.setCursor(0, 48);
  oled.print("Out "); oled.print(outTemp, 1); oled.print("C "); oled.print(outDesc);
  oled.display();
  delay(3000);
}
`;

const WEATHER_GUIDE = `## Overview
The ESP8266 shows the indoor temperature and humidity from a DHT11, and every ten minutes it pulls the current outdoor weather for your city from the free OpenWeatherMap API and prints it underneath. A tidy desktop climate display that teaches both local sensors and web APIs.

## 1. Wiring
Follow the pinout table for every connection.

1. OLED: SDA to **D2** (GPIO4), SCL to **D1** (GPIO5), VCC to 3V3, GND to GND.
2. DHT11: data to **D5** (GPIO14), VCC to 3V3, GND to GND. A 10 kO pull-up from data to 3V3 helps; most DHT11 breakout boards already have one.
3. Power the NodeMCU over USB.

## 2. Power check
1. Both modules run at 3.3 V from the NodeMCU 3V3 pin; that is fine for this low current.
2. Confirm the OLED lights on boot. If it stays blank, the I2C pins or address are wrong.

## 3. Upload code
1. In **Boards Manager** install **esp8266** by ESP8266 Community; select **NodeMCU 1.0**.
2. In **Library Manager** install **Adafruit SSD1306**, **Adafruit GFX**, **DHT sensor library**, and **ArduinoJson** (v6).
3. Get a free API key at openweathermap.org and set \`OWM_KEY\`, \`CITY\`, and your Wi-Fi details.
4. Upload and open Serial at 115200.

## 4. Calibration
1. DHT11 is coarse (+/-2 C, +/-5% RH). For better accuracy swap in a DHT22 and change \`DHTTYPE\`.
2. If the outdoor line stays "--", your API key is wrong or still activating (new keys take a few minutes).

## Troubleshooting
- **Blank OLED:** wrong address; try 0x3D, and confirm SDA=D2 / SCL=D1.
- **nan for temperature:** DHT wiring or pull-up; add a 10 kO resistor from data to 3V3.
- **Forecast never updates:** check the serial log for the HTTP status; 401 means a bad key.
`;

const WEATHER: NativeContent = {
  inputVoltage: "5 V USB; modules run at 3.3 V",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB from a computer or a 5 V phone charger",
  safetyWarnings: [
    "Keep your Wi-Fi password and API key out of any code you publish or share.",
    "Power the OLED and DHT11 from 3V3, not the 5 V (VU) pin.",
    "Check the OLED VCC/GND pin order before powering up; some modules swap them.",
  ],
  codeSnippet: WEATHER_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Adafruit SSD1306", "Adafruit GFX", "DHT sensor library", "ArduinoJson"],
  markdownGuide: WEATHER_GUIDE,
  pinoutTable: [
    { module: "OLED SSD1306", pin: "SDA / SCL", targetPin: "D2 (GPIO4) / D1 (GPIO5)", notes: "0x3C" },
    { module: "OLED", pin: "VCC / GND", targetPin: "3V3 / GND" },
    { module: "DHT11", pin: "DATA", targetPin: "D5 (GPIO14)", notes: "10 kO pull-up to 3V3" },
    { module: "DHT11", pin: "VCC / GND", targetPin: "3V3 / GND" },
  ],
};

// ---------------------------------------------------------------------------
// MQTT temperature & pressure node

const MQTT_CODE = `// ESP32 BME280 telemetry node: publishes JSON over MQTT every 30 s.
#include <WiFi.h>
#include <PubSubClient.h>
#include <Wire.h>
#include <Adafruit_BME280.h>

const char* SSID = "YOUR_WIFI";
const char* PASS = "YOUR_PASSWORD";
const char* MQTT_HOST = "192.168.1.50";   // your broker (Mosquitto / HA)
const int   MQTT_PORT = 1883;
const char* TOPIC = "robocraft/zone1";

Adafruit_BME280 bme;
WiFiClient net;
PubSubClient mqtt(net);

void connectWifi() {
  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) { delay(400); Serial.print("."); }
}

void connectMqtt() {
  while (!mqtt.connected()) {
    if (mqtt.connect("esp32-zone1")) break;
    delay(1000);
  }
}

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  if (!bme.begin(0x76)) { Serial.println("BME280 not found at 0x76"); }
  connectWifi();
  mqtt.setServer(MQTT_HOST, MQTT_PORT);
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) connectWifi();
  if (!mqtt.connected()) connectMqtt();
  mqtt.loop();

  float t = bme.readTemperature();
  float h = bme.readHumidity();
  float p = bme.readPressure() / 100.0F;   // hPa

  char payload[96];
  snprintf(payload, sizeof(payload),
           "{\\"temp\\":%.2f,\\"humidity\\":%.2f,\\"pressure\\":%.2f}", t, h, p);
  mqtt.publish(TOPIC, payload, true);       // retained
  Serial.println(payload);

  delay(30000);
}
`;

const MQTT_GUIDE = `## Overview
A BME280 measures temperature, humidity and barometric pressure. The ESP32 connects to your Wi-Fi and an MQTT broker (Mosquitto, or the one built into Home Assistant) and publishes a JSON message every 30 seconds. Point Grafana or Home Assistant at the topic for a live dashboard.

## 1. Wiring
Follow the pinout table for every connection.

1. BME280: SDA to GPIO21, SCL to GPIO22, VIN to 3V3, GND to GND. It is a 3.3 V part.
2. Many BME280 boards answer at **0x76**; some at 0x77. The sketch uses 0x76.
3. For a battery build, charge a single 18650 with the TP4056 and feed the ESP32 (see the power note).

## 2. Power check
1. On USB, confirm 3.3 V at the BME280.
2. For low-power logging, add \`esp_deep_sleep\` between publishes; the DevKit's USB chip still draws current, so a bare module sleeps far lower.

## 3. Upload code
1. Install the **esp32** board package. Select **ESP32 Dev Module**.
2. In **Library Manager** install **PubSubClient**, **Adafruit BME280** and **Adafruit Unified Sensor**.
3. Set your Wi-Fi, broker IP and topic, then upload.
4. Subscribe from a PC to check: \`mosquitto_sub -h <broker> -t robocraft/zone1\`.

## 4. Calibration
1. Pressure reads absolute; to show sea-level pressure, add your altitude offset.
2. The BME280 self-heats a little; mount it away from the ESP32 regulator for a true room reading.

## Troubleshooting
- **"BME280 not found":** try address 0x77, and check SDA/SCL.
- **Connects to Wi-Fi but not MQTT:** wrong broker IP/port, or the broker needs a username/password (add \`mqtt.connect(id, user, pass)\`).
- **No data in the dashboard:** confirm the topic matches on both ends.
`;

const MQTT: NativeContent = {
  inputVoltage: "5 V USB; BME280 at 3.3 V; optional 1S 18650 via TP4056",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB, or a 1S 18650 charged by a TP4056 (bare ESP32 module for real low power)",
  safetyWarnings: [
    "The TP4056 charges a single 3.7 V cell only. Never connect a 2S pack.",
    "Use a protected 18650 and a TP4056 with DW01 protection.",
    "The BME280 is 3.3 V; power it from 3V3, not VIN.",
    "Keep broker credentials out of shared code.",
  ],
  codeSnippet: MQTT_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["PubSubClient", "Adafruit BME280", "Adafruit Unified Sensor"],
  markdownGuide: MQTT_GUIDE,
  pinoutTable: [
    { module: "BME280", pin: "SDA / SCL", targetPin: "GPIO21 / GPIO22", notes: "I2C 0x76" },
    { module: "BME280", pin: "VIN / GND", targetPin: "3V3 / GND" },
    { module: "TP4056 (optional)", pin: "B+ / B-", targetPin: "18650 + / -" },
    { module: "TP4056 OUT", pin: "+ / -", targetPin: "ESP32 power / GND", notes: "1S only" },
  ],
};

// ---------------------------------------------------------------------------
// ESP32 async web dashboard (DHT22)

const DASH_CODE = `// ESP32 async web dashboard: live DHT22 chart served from flash.
#include <WiFi.h>
#include <ESPAsyncWebServer.h>
#include <DHT.h>

const char* SSID = "YOUR_WIFI";
const char* PASS = "YOUR_PASSWORD";

#define DHTPIN 4
DHT dht(DHTPIN, DHT22);
AsyncWebServer server(80);

const char PAGE[] PROGMEM = R"HTML(
<!doctype html><html><head><meta name=viewport content='width=device-width,initial-scale=1'>
<title>RoboCraft Climate</title>
<script src='https://cdn.jsdelivr.net/npm/chart.js'></script>
<style>body{font-family:sans-serif;text-align:center;margin:1rem}</style></head><body>
<h3>Climate Monitor</h3>
<p>Temp <b id=t>--</b> C &nbsp; Humidity <b id=h>--</b> %</p>
<canvas id=c height=120></canvas>
<script>
const ch=new Chart(c,{type:'line',data:{labels:[],datasets:[
 {label:'Temp',data:[],borderColor:'#e11'},{label:'Humidity',data:[],borderColor:'#18f'}]},
 options:{animation:false,scales:{y:{beginAtZero:false}}}});
async function tick(){
 const r=await (await fetch('/data')).json();
 t.textContent=r.t.toFixed(1); h.textContent=r.h.toFixed(0);
 const now=new Date().toLocaleTimeString();
 ch.data.labels.push(now); ch.data.datasets[0].data.push(r.t); ch.data.datasets[1].data.push(r.h);
 if(ch.data.labels.length>30){ch.data.labels.shift();ch.data.datasets.forEach(d=>d.data.shift());}
 ch.update();
}
setInterval(tick,3000); tick();
</script></body></html>
)HTML";

void setup() {
  Serial.begin(115200);
  dht.begin();
  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) { delay(400); Serial.print("."); }
  Serial.print("\\nDashboard at http://"); Serial.println(WiFi.localIP());

  server.on("/", HTTP_GET, [](AsyncWebServerRequest* req) {
    req->send_P(200, "text/html", PAGE);
  });
  server.on("/data", HTTP_GET, [](AsyncWebServerRequest* req) {
    char json[48];
    snprintf(json, sizeof(json), "{\\"t\\":%.2f,\\"h\\":%.2f}",
             dht.readTemperature(), dht.readHumidity());
    req->send(200, "application/json", json);
  });
  server.begin();
}

void loop() {}   // everything is event-driven
`;

const DASH_GUIDE = `## Overview
The ESP32 hosts a web page on your local network that polls a \`/data\` endpoint every three seconds and plots a live temperature and humidity chart with Chart.js. Because the server is asynchronous, the ESP32 stays responsive with many browser tabs open. Open the IP it prints on boot.

## 1. Wiring
Follow the pinout table for every connection.

1. DHT22: data to **GPIO4**, VCC to 3V3, GND to GND.
2. Add a **10 kO pull-up** from the data line to 3V3 (bare DHT22s need it; AM2302 modules usually include it).

## 2. Power check
1. Power over USB. Confirm 3.3 V at the DHT22.
2. The DHT22 needs about 2 seconds between reads; the 3 s poll respects that.

## 3. Upload code
1. Install the **esp32** board package; select **ESP32 Dev Module**.
2. Install **ESPAsyncWebServer** and **AsyncTCP** (ESP32 fork), plus the **DHT sensor library**.
3. Set Wi-Fi details, upload, and open the printed IP in a browser.

## 4. Calibration
1. The chart keeps the last 30 points; change the \`>30\` cap for a longer window.
2. The Chart.js CDN needs internet on the viewing device; for a fully offline build, host the library in flash with LittleFS.

## Troubleshooting
- **Page loads but no chart:** the viewing device has no internet to reach the Chart.js CDN.
- **nan readings:** DHT22 wiring or missing pull-up.
- **Compile error on AsyncTCP:** install the ESP32 fork of AsyncTCP, not the ESP8266 one.
`;

const DASH: NativeContent = {
  inputVoltage: "5 V USB; DHT22 at 3.3 V",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB from a computer or a 5 V adapter",
  safetyWarnings: [
    "Power the DHT22 from 3V3; its data line then idles at 3.3 V, safe for the ESP32.",
    "Add a 10 kO pull-up on the data line for a bare DHT22.",
    "Keep Wi-Fi credentials out of shared code.",
  ],
  codeSnippet: DASH_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["ESPAsyncWebServer", "AsyncTCP (ESP32 fork)", "DHT sensor library"],
  markdownGuide: DASH_GUIDE,
  pinoutTable: [
    { module: "DHT22 / AM2302", pin: "DATA", targetPin: "GPIO4", notes: "10 kO pull-up to 3V3" },
    { module: "DHT22", pin: "VCC / GND", targetPin: "3V3 / GND" },
  ],
};

// ---------------------------------------------------------------------------
// Wi-Fi gas / smoke alert

const GAS_CODE = `// MQ-2 gas/smoke alert: local buzzer + a webhook push when PPM spikes.
#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClient.h>

const char* SSID = "YOUR_WIFI";
const char* PASS = "YOUR_PASSWORD";
// A webhook URL, e.g. IFTTT Webhooks or a Home Assistant webhook.
const char* WEBHOOK = "http://maker.ifttt.com/trigger/gas/with/key/YOUR_KEY";

const int GAS_AO = A0;        // via divider if the module runs at 5 V
const int BUZZER = D6;        // GPIO12
const int LED = D7;           // GPIO13

int threshold = 400;          // set after the clean-air baseline (see guide)
unsigned long lastAlert = 0;

void alert(int value) {
  digitalWrite(BUZZER, HIGH); digitalWrite(LED, HIGH);
  if (millis() - lastAlert > 60000UL && WiFi.status() == WL_CONNECTED) {
    WiFiClient client; HTTPClient http;
    http.begin(client, WEBHOOK);
    http.GET();                // fire-and-forget notification
    http.end();
    lastAlert = millis();
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(BUZZER, OUTPUT); pinMode(LED, OUTPUT);
  WiFi.begin(SSID, PASS);
  unsigned long t0 = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - t0 < 10000) delay(400);
  Serial.println("\\nWarming up MQ-2 (allow 24-48 h for first use)...");
}

void loop() {
  int v = analogRead(GAS_AO);
  Serial.println(v);
  if (v > threshold) alert(v);
  else { digitalWrite(BUZZER, LOW); digitalWrite(LED, LOW); }
  delay(500);
}
`;

const GAS_GUIDE = `## Overview
The MQ-2 sensor responds to smoke, LPG, propane and methane. When its reading climbs past a threshold the ESP8266 sounds a local buzzer immediately and, no more than once a minute, fires a webhook so you get a phone notification. A practical first safety project.

## 1. Wiring
Follow the pinout table for every connection.

1. MQ-2: VCC to **5V (VU)** (the heater needs 5 V), GND to GND.
2. **Level-shift the analog output.** At a 5 V supply the MQ-2 AO can swing to ~5 V, but the ESP8266 A0 pin tolerates about 1 V internally scaled to 3.3 V max. Use a divider (e.g. 10 kO series + 20 kO to GND) so AO never exceeds the NodeMCU A0 range.
3. Buzzer to D6, indicator LED (220 O) to D7.

## 2. Power check
1. The MQ-2 heater draws ~150 mA and gets warm; that is normal.
2. **Burn-in:** a new MQ-2 needs 24-48 hours powered before readings settle, and a few minutes of warm-up on every power-up.
3. Confirm the A0 reading sits low in clean air and rises when you wave a lighter (unlit, gas only) nearby.

## 3. Upload code
1. Install the **esp8266** board package; select **NodeMCU 1.0**.
2. Set Wi-Fi and your webhook URL (IFTTT Webhooks or a Home Assistant webhook).
3. Upload and open Serial at 115200 to read raw values.

## 4. Calibration
1. Note the clean-air baseline reading and set \`threshold\` well above it.
2. Test with a small, safe gas source (an unlit lighter's gas). Do not test with open flame.

## Troubleshooting
- **Always alarms:** threshold too low, or AO is over-driving A0 without the divider.
- **Never alarms:** heater not on 5 V, or the divider ratio is too aggressive.
- **No notification:** check the webhook URL and that Wi-Fi connected (watch Serial).
`;

const GAS: NativeContent = {
  inputVoltage: "5 V USB (MQ-2 heater needs 5 V); ESP8266 logic at 3.3 V",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB or 5 V adapter; the MQ-2 heater runs from the 5 V (VU) pin",
  safetyWarnings: [
    "This is a learning aid, NOT a certified gas or smoke detector. Keep a real alarm for safety.",
    "Divide the MQ-2 analog output down before the ESP8266 A0 pin, or you will damage the ADC.",
    "Never test with an open flame. Use only a small, controlled gas source and ventilate.",
    "The MQ-2 runs hot by design; keep it away from flammable material and give it 24-48 h burn-in.",
  ],
  codeSnippet: GAS_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["esp8266 board package (ESP8266HTTPClient bundled)"],
  markdownGuide: GAS_GUIDE,
  pinoutTable: [
    { module: "MQ-2", pin: "VCC / GND", targetPin: "5V (VU) / GND", notes: "Heater needs 5 V" },
    { module: "MQ-2", pin: "AO", targetPin: "A0 via divider", notes: "10 kO series + 20 kO to GND" },
    { module: "Buzzer", pin: "+", targetPin: "D6 (GPIO12)" },
    { module: "LED", pin: "+", targetPin: "D7 (GPIO13)", notes: "220 O series" },
  ],
};

// ---------------------------------------------------------------------------
// Ultrasonic water-tank level

const TANK_CODE = `// Ultrasonic tank level: HC-SR04 measures the air gap, OLED shows a %% bar,
// a relay cuts the pump at full and runs it when low. ESP32.
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const int TRIG = 5, ECHO = 18;    // ECHO via a 5V->3V3 divider!
const int RELAY = 26;             // pump, active-LOW

const float TANK_EMPTY_CM = 40.0; // sensor-to-water distance when empty
const float TANK_FULL_CM  = 5.0;  // distance when full
const int PUMP_ON_PCT = 25;       // start filling below this
const int PUMP_OFF_PCT = 95;      // stop at this

Adafruit_SSD1306 oled(128, 64, &Wire, -1);
bool pumping = false;

long readCm() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long us = pulseIn(ECHO, HIGH, 30000UL);
  return us == 0 ? TANK_EMPTY_CM : us / 58;
}

int levelPct() {
  float cm = readCm();
  float pct = (TANK_EMPTY_CM - cm) / (TANK_EMPTY_CM - TANK_FULL_CM) * 100.0;
  return constrain((int)pct, 0, 100);
}

void pump(bool on) { digitalWrite(RELAY, on ? LOW : HIGH); pumping = on; }

void setup() {
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT); pinMode(RELAY, OUTPUT);
  pump(false);
  Wire.begin(21, 22);
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  oled.setTextColor(SSD1306_WHITE);
}

void loop() {
  int pct = levelPct();
  if (pct <= PUMP_ON_PCT) pump(true);
  if (pct >= PUMP_OFF_PCT) pump(false);

  oled.clearDisplay();
  oled.setTextSize(2); oled.setCursor(0, 0);
  oled.print(pct); oled.println("%");
  oled.setTextSize(1); oled.setCursor(0, 20);
  oled.print("Pump: "); oled.println(pumping ? "ON" : "OFF");
  oled.drawRect(0, 40, 128, 18, SSD1306_WHITE);
  oled.fillRect(2, 42, (124 * pct) / 100, 14, SSD1306_WHITE);
  oled.display();
  delay(1000);
}
`;

const TANK_GUIDE = `## Overview
An HC-SR04 at the top of the tank measures the air gap down to the water surface. The ESP32 turns that into a fill percentage, draws a bar on the OLED, and switches a relay to run a fill pump when the level is low and cut it when the tank is full. Non-contact, so nothing corrodes in the water.

## 1. Wiring
Follow the pinout table for every connection.

1. **ESP32 is 3.3 V and not 5 V tolerant.** The HC-SR04 ECHO line must pass through a divider (1 kO series + 2 kO to GND) before GPIO18. TRIG on GPIO5 can be driven directly.
2. OLED: SDA to GPIO21, SCL to GPIO22.
3. Relay IN to GPIO26, VCC to 5V (VIN). Wire the pump on the relay's NO/COM with its own supply.
4. Mount the sensor pointing straight down, clear of the inlet splash.

## 2. Power check
1. Measure the ECHO divider output: it must peak near 3.3 V, never 5 V.
2. Give the pump its own supply; share only ground.

## 3. Upload code
1. Install the **esp32** board package; install **Adafruit SSD1306** and **Adafruit GFX**.
2. Set \`TANK_EMPTY_CM\` and \`TANK_FULL_CM\` to your tank, then upload.

## 4. Calibration
1. With the tank empty, read the distance and set \`TANK_EMPTY_CM\`. Fill it and set \`TANK_FULL_CM\`.
2. Keep hysteresis between \`PUMP_ON_PCT\` and \`PUMP_OFF_PCT\` so the pump does not chatter near one level.
3. Foam or ripples scatter the echo; average several reads if the percentage jumps.

## Troubleshooting
- **ESP32 resets / weird values:** 5 V reached a GPIO. Recheck the ECHO divider.
- **Level pinned at 0 or 100:** empty/full distances are swapped or wrong.
- **Pump chatters:** widen the on/off gap.
`;

const TANK: NativeContent = {
  inputVoltage: "5 V USB for the ESP32; the pump needs its own supply",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB/5 V for the ESP32 and relay logic; a separate supply for the pump, grounds joined",
  safetyWarnings: [
    "The ESP32 is NOT 5 V tolerant. The HC-SR04 ECHO must go through a 5 V to 3.3 V divider.",
    "Never run the pump from the ESP32. Switch it with the relay on its own supply.",
    "Keep all electronics above the maximum water line and away from splash.",
    "Use a low-voltage DC pump; do not switch mains with a hobby relay unless you are trained for it.",
  ],
  codeSnippet: TANK_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Adafruit SSD1306", "Adafruit GFX"],
  markdownGuide: TANK_GUIDE,
  pinoutTable: [
    { module: "HC-SR04", pin: "TRIG", targetPin: "GPIO5" },
    { module: "HC-SR04", pin: "ECHO", targetPin: "GPIO18 via divider", notes: "5V->3V3" },
    { module: "OLED", pin: "SDA / SCL", targetPin: "GPIO21 / GPIO22", notes: "0x3C" },
    { module: "Relay", pin: "IN", targetPin: "GPIO26", notes: "Active-LOW; pump on NO/COM" },
  ],
};

// ---------------------------------------------------------------------------
// Pico W NTP clock + thermometer (MicroPython)

const CLOCK_CODE = `# Pico W NTP clock + room thermometer (MicroPython).
# Needs an I2C LCD driver on the Pico: copy lcd_api.py and pico_i2c_lcd.py
# to the board (available from the standard RPi-Pico-I2C-LCD project).
import network, ntptime, time
from machine import Pin, I2C
import dht
from pico_i2c_lcd import I2cLcd

SSID = "YOUR_WIFI"
PASS = "YOUR_PASSWORD"
UTC_OFFSET = 5 * 3600            # PKT = UTC+5

i2c = I2C(0, sda=Pin(0), scl=Pin(1), freq=400000)
lcd = I2cLcd(i2c, 0x27, 2, 16)   # most 16x2 I2C backpacks are 0x27
sensor = dht.DHT11(Pin(2))

def connect():
    wlan = network.WLAN(network.STA_IF)
    wlan.active(True)
    wlan.connect(SSID, PASS)
    for _ in range(20):
        if wlan.isconnected():
            return True
        time.sleep(1)
    return False

lcd.clear()
lcd.putstr("Connecting...")
if connect():
    try:
        ntptime.settime()        # sets the RTC in UTC
    except Exception as e:
        print("NTP failed:", e)

last_env = 0
temp = hum = 0
while True:
    t = time.localtime(time.time() + UTC_OFFSET)
    clock = "%02d:%02d:%02d" % (t[3], t[4], t[5])

    if time.time() - last_env > 5:      # DHT11 only once every few seconds
        try:
            sensor.measure()
            temp, hum = sensor.temperature(), sensor.humidity()
        except OSError:
            pass
        last_env = time.time()

    lcd.move_to(0, 0); lcd.putstr("Time " + clock + "   ")
    lcd.move_to(0, 1); lcd.putstr("%dC  %d%% RH   " % (temp, hum))
    time.sleep(1)
`;

const CLOCK_GUIDE = `## Overview
The Pico W joins your Wi-Fi, sets its clock from an internet NTP server, and then shows the time on an I2C 16x2 LCD alongside the room temperature and humidity from a DHT11. No RTC module needed: the time is always correct after a sync.

## 1. Wiring
Follow the pinout table for every connection.

1. I2C LCD backpack: SDA to GP0, SCL to GP1, VCC to **VBUS (5V)** (the LCD needs 5 V), GND to GND. The backpack's I2C lines are open-drain and idle at 3.3 V from the Pico's pull-ups, so this is safe.
2. DHT11: data to GP2, VCC to 3V3, GND to GND.
3. Power the Pico W over USB.

## 2. Power check
1. The LCD is dim or blank if run from 3.3 V; use the 5 V VBUS pin for its VCC.
2. Turn the blue contrast trimmer on the LCD backpack until the text is clear.

## 3. Upload code
1. Flash **MicroPython for Pico W** (the W build, with Wi-Fi), then open **Thonny**.
2. Copy \`lcd_api.py\` and \`pico_i2c_lcd.py\` to the Pico (from the common RPi-Pico-I2C-LCD project).
3. Save this script as \`main.py\`. Set your Wi-Fi and UTC offset.

## 4. Calibration
1. If the LCD shows blocks or nothing, scan I2C for the real address (0x27 or 0x3F) and adjust the contrast trimmer.
2. Set \`UTC_OFFSET\` for your timezone.

## Troubleshooting
- **ImportError pico_i2c_lcd:** the driver files are not on the board.
- **Time wrong by hours:** fix \`UTC_OFFSET\`.
- **NTP failed:** no internet, or the firmware is the non-W build with no Wi-Fi.
`;

const CLOCK: NativeContent = {
  inputVoltage: "5 V USB; LCD on 5 V (VBUS), DHT11 on 3.3 V",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB from a computer or a 5 V adapter",
  safetyWarnings: [
    "Power the LCD backpack from VBUS (5 V); its I2C lines still idle at 3.3 V from the Pico, which is safe.",
    "Use the Pico **W** firmware; the plain Pico has no Wi-Fi and cannot sync NTP.",
    "Keep your Wi-Fi password out of any shared copy of main.py.",
  ],
  codeSnippet: CLOCK_CODE,
  codeLanguage: "MICROPYTHON",
  requiredLibraries: ["MicroPython for Pico W", "lcd_api.py", "pico_i2c_lcd.py"],
  markdownGuide: CLOCK_GUIDE,
  pinoutTable: [
    { module: "I2C LCD", pin: "SDA / SCL", targetPin: "GP0 / GP1", notes: "0x27 or 0x3F" },
    { module: "I2C LCD", pin: "VCC / GND", targetPin: "VBUS (5V) / GND" },
    { module: "DHT11", pin: "DATA", targetPin: "GP2" },
    { module: "DHT11", pin: "VCC / GND", targetPin: "3V3 / GND" },
  ],
};

// ---------------------------------------------------------------------------
// Greenhouse controller (capstone)

const GREENHOUSE_CODE = `// Greenhouse hub: BME280 + soil probe drive a vent servo and a pump relay,
// with status on a 16x2 I2C LCD. ESP32. (Add cloud logging as an extension.)
#include <Wire.h>
#include <Adafruit_BME280.h>
#include <ESP32Servo.h>
#include <LiquidCrystal_I2C.h>

const int SOIL_PIN = 34;      // ADC1
const int VENT_PIN = 25;      // servo
const int PUMP_RELAY = 26;    // active-LOW

const float VENT_OPEN_C = 30.0;   // open the vent above this temperature
const float VENT_SHUT_C = 26.0;   // close it below this (hysteresis)
const int SOIL_DRY_PCT = 35;      // run the pump below this
const int DRY_RAW = 3200, WET_RAW = 1300;

Adafruit_BME280 bme;
Servo vent;
LiquidCrystal_I2C lcd(0x27, 16, 2);

int soilPct() {
  return constrain(map(analogRead(SOIL_PIN), DRY_RAW, WET_RAW, 0, 100), 0, 100);
}
void pump(bool on) { digitalWrite(PUMP_RELAY, on ? LOW : HIGH); }

void setup() {
  Serial.begin(115200);
  pinMode(PUMP_RELAY, OUTPUT); pump(false);
  analogReadResolution(12);
  Wire.begin(21, 22);
  bme.begin(0x76);
  lcd.init(); lcd.backlight();
  vent.attach(VENT_PIN);
  vent.write(0);                   // closed
}

void loop() {
  float t = bme.readTemperature();
  int soil = soilPct();

  static bool ventOpen = false;
  if (t > VENT_OPEN_C) ventOpen = true;
  if (t < VENT_SHUT_C) ventOpen = false;
  vent.write(ventOpen ? 90 : 0);

  bool watering = soil < SOIL_DRY_PCT;
  pump(watering);

  lcd.setCursor(0, 0);
  lcd.printf("T%2.0fC Soil%3d%%", t, soil);
  lcd.setCursor(0, 1);
  lcd.printf("Vent:%s Pmp:%s ", ventOpen ? "O" : "-", watering ? "ON" : "--");

  delay(2000);
}
`;

const GREENHOUSE_GUIDE = `## Overview
A semester-scale controller that keeps a small greenhouse in range: a BME280 watches temperature and humidity, a soil probe watches the bed, and the ESP32 opens a vent servo when it gets too hot and runs a pump via a relay when the soil is dry. A 16x2 LCD shows live status. The natural extension is cloud logging (MQTT or an HTTP endpoint).

## 1. Wiring
Follow the pinout table for every connection.

1. Shared I2C bus: BME280 and the LCD both on SDA GPIO21, SCL GPIO22. LCD VCC to 5V (VIN); BME280 VIN to 3V3.
2. Soil probe AO to GPIO34, powered from 3V3.
3. Vent servo signal to GPIO25; power the servo from a 5 V supply (not 3V3) with grounds joined.
4. Pump relay IN to GPIO26, pump on the relay's NO/COM with its own supply.

## 2. Power check
1. Three actuators (servo, pump, relay) mean several supplies; give the servo and pump their own 5 V and join every ground.
2. Confirm the BME280 and LCD both answer on I2C before adding actuators.

## 3. Upload code
1. Install the **esp32** board package. Install **Adafruit BME280**, **Adafruit Unified Sensor**, **ESP32Servo**, and **LiquidCrystal_I2C**.
2. Set thresholds and the soil calibration, then upload.

## 4. Calibration
1. Calibrate the soil probe's \`DRY_RAW\`/\`WET_RAW\` as in the irrigation project.
2. Set \`VENT_OPEN_C\`/\`VENT_SHUT_C\` with a gap so the vent does not buzz on and off.
3. Set the servo's 0 and 90 degree positions to your real vent travel.

## Troubleshooting
- **LCD blank:** wrong address (try 0x3F) or contrast trimmer; also confirm it is on 5 V.
- **Vent jitters:** no hysteresis gap, or the servo shares the ESP32 supply.
- **Soil always dry/wet:** recalibrate \`DRY_RAW\`/\`WET_RAW\`, and confirm the probe is on an ADC1 pin.
`;

const GREENHOUSE: NativeContent = {
  inputVoltage: "5 V USB for the ESP32/LCD; separate 5 V for the servo and pump",
  logicLevel: "LOGIC_3V3",
  powerSource: "USB/5 V for logic and LCD; separate 5 V supplies for the vent servo and pump, grounds joined",
  safetyWarnings: [
    "Never power the servo or pump from the ESP32. Use separate 5 V supplies with a common ground.",
    "Keep electronics dry and above the watering zone; this is a low-voltage DC project only.",
    "The BME280 is 3.3 V; the LCD backpack is 5 V. Wire each to the right rail.",
    "Add a flyback diode across the DC pump.",
  ],
  codeSnippet: GREENHOUSE_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["Adafruit BME280", "Adafruit Unified Sensor", "ESP32Servo", "LiquidCrystal_I2C"],
  markdownGuide: GREENHOUSE_GUIDE,
  pinoutTable: [
    { module: "BME280", pin: "SDA / SCL", targetPin: "GPIO21 / GPIO22", notes: "3V3; 0x76" },
    { module: "LCD 16x2 I2C", pin: "SDA / SCL", targetPin: "GPIO21 / GPIO22", notes: "5 V; 0x27" },
    { module: "Soil probe", pin: "AO", targetPin: "GPIO34", notes: "ADC1" },
    { module: "Vent servo", pin: "Signal", targetPin: "GPIO25", notes: "Separate 5 V" },
    { module: "Pump relay", pin: "IN", targetPin: "GPIO26", notes: "Active-LOW" },
  ],
};

// ---------------------------------------------------------------------------
// Deep-sleep door sensor

const DOOR_CODE = `// Deep-sleep Wi-Fi door sensor: wakes on a reed/button, sends a webhook,
// then sleeps again. ESP32 on a single 18650 via TP4056.
#include <WiFi.h>
#include <HTTPClient.h>

const char* SSID = "YOUR_WIFI";
const char* PASS = "YOUR_PASSWORD";
const char* WEBHOOK = "http://maker.ifttt.com/trigger/door/with/key/YOUR_KEY";

#define WAKE_PIN GPIO_NUM_33     // RTC-capable pin: reed switch / button to GND

void sendAlert() {
  WiFi.begin(SSID, PASS);
  unsigned long t0 = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - t0 < 8000) delay(200);
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(WEBHOOK);
    http.GET();
    http.end();
  }
}

void setup() {
  Serial.begin(115200);
  esp_sleep_wakeup_cause_t cause = esp_sleep_get_wakeup_cause();
  if (cause == ESP_SLEEP_WAKEUP_EXT0) {
    Serial.println("Door event -> alert");
    sendAlert();
  }
  // Sleep until the pin goes LOW again (door opens / button press).
  esp_sleep_enable_ext0_wakeup(WAKE_PIN, 0);
  Serial.println("Sleeping...");
  delay(100);
  esp_deep_sleep_start();
}

void loop() {}   // never reached; setup() runs each wake then sleeps
`;

const DOOR_GUIDE = `## Overview
Most of the time the ESP32 is in deep sleep, drawing very little. A magnetic reed switch (or a button) on an RTC-capable pin wakes it the instant the door opens; it connects to Wi-Fi, fires a webhook to notify your phone, and goes straight back to sleep. The whole program lives in \`setup()\` because every wake starts fresh.

## 1. Wiring
Follow the pinout table for every connection.

1. Reed switch (or button) between **GPIO33** and GND. The pin wakes on LOW (ext0).
2. Add an external 100 kO pull-up from GPIO33 to 3V3 so the pin is defined while asleep (the internal pull-ups are limited in deep sleep).
3. Power: charge a single 18650 through a TP4056. Feed the cell to a 3.3 V LDO (e.g. MCP1700) into the ESP32 **3V3** pin for the lowest sleep current.

## 2. Power check
1. The ESP32 DevKit's USB-serial chip and regulator keep drawing current in deep sleep (often several mA). For true months-on-a-cell life, use a bare ESP32 module and the LDO path above.
2. Confirm the board wakes and sends on the first door event before sealing it up.

## 3. Upload code
1. Install the **esp32** board package; select **ESP32 Dev Module**.
2. Set Wi-Fi and your webhook, then upload (over USB; unplug for battery running).
3. Watch Serial: it prints the wake cause, sends, then "Sleeping...".

## 4. Calibration
1. Choose ext0 polarity to match your switch: \`0\` wakes on LOW (door opens pulls to GND). Flip to \`1\` for the opposite.
2. Increase the Wi-Fi connect timeout if your router is slow to associate.

## Troubleshooting
- **Never wakes:** the wake pin is not RTC-capable, or there is no defined level; add the external pull-up.
- **Wakes continuously:** the switch is bouncing or wired to the wrong level.
- **Battery dies fast:** you are measuring the DevKit's idle draw, not true deep sleep; use a bare module.
`;

const DOOR: NativeContent = {
  inputVoltage: "3.3 V to the ESP32 3V3 pin from a 1S 18650 via an LDO; USB for programming",
  logicLevel: "LOGIC_3V3",
  powerSource: "Single 18650 charged by a TP4056, through a 3.3 V LDO into the ESP32 3V3 pin",
  safetyWarnings: [
    "The TP4056 charges one 3.7 V cell only; never a 2S pack.",
    "Use a protected 18650 and a TP4056 with DW01 protection; retire any swollen cell.",
    "Do not feed a raw 18650 (up to 4.2 V) into the 3V3 pin. Use a 3.3 V LDO between them.",
    "Unplug USB before running from the battery so the two supplies never back-feed.",
  ],
  codeSnippet: DOOR_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["esp32 board package (HTTPClient bundled)"],
  markdownGuide: DOOR_GUIDE,
  pinoutTable: [
    { module: "Reed / button", pin: "One side", targetPin: "GPIO33", notes: "RTC wake pin; 100 kO pull-up to 3V3" },
    { module: "Reed / button", pin: "Other side", targetPin: "GND" },
    { module: "TP4056", pin: "B+ / B-", targetPin: "18650 + / -" },
    { module: "TP4056 OUT -> LDO", pin: "3.3 V out", targetPin: "ESP32 3V3", notes: "LDO such as MCP1700" },
  ],
};

// ---------------------------------------------------------------------------
// Smart parking slot counter

const PARKING_CODE = `// Parking counter: entry + exit IR beams count cars, an I2C LCD shows free
// slots, and a servo barrier lifts while slots remain. Arduino Uno.
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Servo.h>

const int IR_ENTRY = 2, IR_EXIT = 3;   // LOW when a car blocks the beam
const int SERVO_PIN = 9;
const int TOTAL_SLOTS = 10;

LiquidCrystal_I2C lcd(0x27, 16, 2);
Servo barrier;
int occupied = 0;

void showLcd() {
  lcd.setCursor(0, 0); lcd.print("RoboCraft Parking");
  lcd.setCursor(0, 1);
  int free = TOTAL_SLOTS - occupied;
  lcd.print("Free: "); lcd.print(free); lcd.print("/"); lcd.print(TOTAL_SLOTS);
  lcd.print(free > 0 ? " OPEN " : " FULL ");
}

void openBarrier() { barrier.write(90); delay(2000); barrier.write(0); }

void setup() {
  pinMode(IR_ENTRY, INPUT); pinMode(IR_EXIT, INPUT);
  lcd.init(); lcd.backlight();
  barrier.attach(SERVO_PIN); barrier.write(0);
  showLcd();
}

void loop() {
  if (digitalRead(IR_ENTRY) == LOW && occupied < TOTAL_SLOTS) {
    occupied++;
    openBarrier();
    showLcd();
    delay(500);                 // debounce one car
  }
  if (digitalRead(IR_EXIT) == LOW && occupied > 0) {
    occupied--;
    openBarrier();
    showLcd();
    delay(500);
  }
}
`;

const PARKING_GUIDE = `## Overview
Two IR beam sensors, one at the entry and one at the exit, detect a car passing. The Uno keeps a running count of occupied bays, shows the free count on a 16x2 LCD, and lifts a servo barrier for a couple of seconds whenever a car enters or leaves, as long as slots remain.

## 1. Wiring
Follow the pinout table for every connection.

1. Entry IR sensor OUT to D2, exit IR sensor OUT to D3; power both from 5V and GND. Most IR obstacle modules read **LOW** when something blocks the beam.
2. I2C LCD: SDA to A4, SCL to A5, VCC to 5V, GND to GND.
3. Barrier servo signal to D9; for a stronger barrier use an MG90/MG996R on a separate 5 V supply.

## 2. Power check
1. On USB the LCD and IR sensors are fine; a hungry metal-gear servo wants its own 5 V.
2. Turn each IR module's trimmer so its indicator LED switches cleanly at the distance a car sits.

## 3. Upload code
1. Install **LiquidCrystal_I2C**; **Servo** and **Wire** ship with the IDE.
2. Set \`TOTAL_SLOTS\` and upload.

## 4. Calibration
1. If a single car counts twice, increase the debounce \`delay\` or add a short "beam clear" wait.
2. Adjust each IR trimmer for reliable triggering without false reads from the floor.
3. Set the servo's 0 and 90 degree angles to your real barrier down/up positions.

## Troubleshooting
- **Count drifts:** cross-triggering between the two beams; separate them or shield from sunlight (IR sensors hate direct sun).
- **LCD blank:** wrong I2C address (try 0x3F) or contrast trimmer.
- **Barrier does not return:** the servo is stalling at an end stop; limit its travel.
`;

const PARKING: NativeContent = {
  inputVoltage: "5 V (USB); heavier barrier servos on a separate 5 V supply",
  logicLevel: "LOGIC_5V",
  powerSource: "USB or 5 V adapter; a metal-gear barrier servo gets its own 5 V, grounds joined",
  safetyWarnings: [
    "IR beam sensors misfire in direct sunlight; shade them for an outdoor demo.",
    "A metal-gear servo can draw enough to reset the Uno; give it a separate 5 V supply.",
    "Keep fingers clear of the barrel when the barrier moves.",
  ],
  codeSnippet: PARKING_CODE,
  codeLanguage: "ARDUINO_CPP",
  requiredLibraries: ["LiquidCrystal_I2C", "Servo (bundled)"],
  markdownGuide: PARKING_GUIDE,
  pinoutTable: [
    { module: "IR entry", pin: "OUT", targetPin: "D2", notes: "LOW when blocked" },
    { module: "IR exit", pin: "OUT", targetPin: "D3", notes: "LOW when blocked" },
    { module: "IR sensors", pin: "VCC / GND", targetPin: "5V / GND" },
    { module: "LCD 16x2 I2C", pin: "SDA / SCL", targetPin: "A4 / A5", notes: "0x27" },
    { module: "Barrier servo", pin: "Signal", targetPin: "D9" },
  ],
};

// ---------------------------------------------------------------------------

export const IOT_NATIVE: Record<string, NativeContent> = {
  "smart-plant-automated-irrigation": IRRIGATION,
  "esp8266-live-oled-weather-station": WEATHER,
  "mqtt-industrial-temp-monitor": MQTT,
  "esp32-web-dashboard-dht22": DASH,
  "iot-air-quality-gas-alert": GAS,
  "smart-water-tank-level-monitor": TANK,
  "pico-w-ntp-desk-clock": CLOCK,
  "smart-greenhouse-controller": GREENHOUSE,
  "battery-powered-door-sensor": DOOR,
  "smart-parking-lot-counter": PARKING,
};
