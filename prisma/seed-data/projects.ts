import {
  BuildTime,
  CodeLanguage,
  Difficulty,
  LogicLevel,
  ProjectDomain,
  SourceType,
} from "@prisma/client";
import { NATIVE_CONTENT } from "./native-content";

export interface SeedProjectBomItem {
  componentSlug: string;
  quantity?: number;
  isOptional?: boolean;
  notes?: string;
}

export interface SeedProject {
  slug: string;
  title: string;
  summary: string;
  difficulty: Difficulty;
  buildTime: BuildTime;
  domain: ProjectDomain;
  sourceType: SourceType;
  sourceSite?: string;
  externalUrl?: string;
  markdownGuide?: string;
  pinoutTable?: Array<{ module: string; pin: string; targetPin: string; notes?: string }>;
  githubUrl?: string;
  youtubeUrl?: string;
  schematicUrl?: string;
  inputVoltage?: string;
  logicLevel?: LogicLevel;
  powerSource?: string;
  safetyWarnings?: string[];
  codeSnippet?: string;
  codeLanguage?: CodeLanguage;
  requiredLibraries?: string[];
  tags: string[];
  bom: SeedProjectBomItem[];
}

export const SEED_PROJECTS: SeedProject[] = [
  // ========================
  // AUTONOMOUS ROBOTICS (12)
  // ========================
  {
    slug: "line-following-robot-l298n",
    title: "2WD Line-Following Robot with PID Control",
    summary:
      "Classic autonomous rover using dual IR line sensors and an L298N H-bridge to track black-tape paths with smooth proportional steering.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "ROBOTICS",
    sourceType: "COMMUNITY",
    githubUrl: "https://github.com/robocraft-samples/line-follower-pid",
    ...NATIVE_CONTENT["line-following-robot-l298n"],
    tags: ["robotics", "pid", "line-follower", "arduino", "l298n"],
    bom: [
      { componentSlug: "arduino-uno-r3" },
      { componentSlug: "l298n-motor-driver" },
      { componentSlug: "dc-tt-motor", quantity: 2 },
      { componentSlug: "ir-line-sensor", quantity: 2 },
      { componentSlug: "18650-battery-pack" },
      { componentSlug: "jumper-wires", isOptional: true },
    ],
  },
  {
    slug: "obstacle-avoiding-ultrasonic-car",
    title: "Obstacle-Avoiding Ultrasonic Rover",
    summary:
      "Autonomous 2WD robot that sweeps an HC-SR04 ultrasonic sensor on an SG90 servo to scan left/right clearance before steering.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "ROBOTICS",
    sourceType: "COMMUNITY",
    sourceSite: "Arduino Project Hub",
    externalUrl: "https://projecthub.arduino.cc/",
    ...NATIVE_CONTENT["obstacle-avoiding-ultrasonic-car"],
    tags: ["robotics", "ultrasonic", "servo", "autonomous"],
    bom: [
      { componentSlug: "arduino-uno-r3" },
      { componentSlug: "hc-sr04-ultrasonic" },
      { componentSlug: "sg90-servo" },
      { componentSlug: "l298n-motor-driver" },
      { componentSlug: "dc-tt-motor", quantity: 2 },
      { componentSlug: "18650-battery-pack" },
    ],
  },
  {
    slug: "esp32-cam-wifi-remote-rover",
    title: "ESP32-CAM Wi-Fi Video Streaming Rover",
    summary:
      "Browser-controlled FPV robot streaming live MJPEG video over local Wi-Fi with on-screen directional drive controls.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "ROBOTICS",
    sourceType: "COMMUNITY",
    sourceSite: "Random Nerd Tutorials",
    externalUrl: "https://randomnerdtutorials.com/esp32-cam-car-robot-web-server/",
    ...NATIVE_CONTENT["esp32-cam-wifi-remote-rover"],
    tags: ["esp32-cam", "fpv", "wifi", "rover", "web-server"],
    bom: [
      { componentSlug: "esp32-cam" },
      { componentSlug: "l298n-motor-driver" },
      { componentSlug: "dc-tt-motor", quantity: 2 },
      { componentSlug: "lm2596-buck-converter", notes: "Stable 5V rail for ESP32-CAM" },
      { componentSlug: "18650-battery-pack" },
    ],
  },
  {
    slug: "4dof-robotic-arm-pca9685",
    title: "4-DOF Desktop Robotic Arm with Joystick Control",
    summary:
      "Four-axis articulated arm driven via a PCA9685 I2C PWM controller and controlled in real time with dual analog joysticks.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "ROBOTICS",
    sourceType: "COMMUNITY",
    sourceSite: "Instructables",
    externalUrl: "https://www.instructables.com/",
    ...NATIVE_CONTENT["4dof-robotic-arm-pca9685"],
    tags: ["robotic-arm", "pca9685", "servo", "kinematics"],
    bom: [
      { componentSlug: "arduino-uno-r3" },
      { componentSlug: "pca9685-pwm-driver" },
      { componentSlug: "sg90-servo", quantity: 4 },
      { componentSlug: "joystick-module", quantity: 2 },
      { componentSlug: "lm2596-buck-converter" },
    ],
  },
  {
    slug: "self-balancing-robot-mpu6050",
    title: "Two-Wheel Self-Balancing Inverted Pendulum Robot",
    summary:
      "Closed-loop PID balancing bot fusing accelerometer and gyroscope data from an MPU6050 IMU to stay upright on two wheels.",
    difficulty: "ADVANCED",
    buildTime: "SEMESTER",
    domain: "ROBOTICS",
    sourceType: "COMMUNITY",
    sourceSite: "Circuit Digest",
    externalUrl: "https://circuitdigest.com/",
    ...NATIVE_CONTENT["self-balancing-robot-mpu6050"],
    tags: ["pid", "imu", "mpu6050", "control-systems", "capstone"],
    bom: [
      { componentSlug: "arduino-nano" },
      { componentSlug: "mpu6050-imu" },
      { componentSlug: "l298n-motor-driver" },
      { componentSlug: "dc-tt-motor", quantity: 2 },
      { componentSlug: "18650-battery-pack" },
      { componentSlug: "oled-096-i2c", isOptional: true, notes: "Live pitch angle readout" },
    ],
  },
  {
    slug: "bluetooth-rc-car-hc05",
    title: "Smartphone Bluetooth RC Car (HC-05)",
    summary:
      "Wireless rover controlled from an Android serial app over HC-05 Bluetooth with horn buzzer and headlight LEDs.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "ROBOTICS",
    sourceType: "COMMUNITY",
    sourceSite: "Arduino Project Hub",
    externalUrl: "https://projecthub.arduino.cc/",
    ...NATIVE_CONTENT["bluetooth-rc-car-hc05"],
    tags: ["bluetooth", "hc-05", "rc-car", "beginner"],
    bom: [
      { componentSlug: "arduino-uno-r3" },
      { componentSlug: "hc05-bluetooth" },
      { componentSlug: "l298n-motor-driver" },
      { componentSlug: "dc-tt-motor", quantity: 2 },
      { componentSlug: "18650-battery-pack" },
      { componentSlug: "active-buzzer", isOptional: true },
    ],
  },
  {
    slug: "pico-maze-solver-robot",
    title: "RP2040 Left-Hand-Rule Maze Solver",
    summary:
      "Fast MicroPython rover built on Raspberry Pi Pico using three ultrasonic/IR sensors to navigate walled mazes.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "ROBOTICS",
    sourceType: "COMMUNITY",
    sourceSite: "Hackster.io",
    externalUrl: "https://www.hackster.io/",
    ...NATIVE_CONTENT["pico-maze-solver-robot"],
    tags: ["rp2040", "micropython", "maze-solver", "pico"],
    bom: [
      { componentSlug: "raspberry-pi-pico" },
      { componentSlug: "l298n-motor-driver" },
      { componentSlug: "dc-tt-motor", quantity: 2 },
      { componentSlug: "hc-sr04-ultrasonic", quantity: 2 },
      { componentSlug: "ir-line-sensor" },
      { componentSlug: "18650-battery-pack" },
    ],
  },
  {
    slug: "nema17-cnc-pen-plotter",
    title: "2-Axis NEMA 17 Stepper Pen Plotter",
    summary:
      "CoreXY/Cartesian drawing machine using A4988 stepper drivers and an SG90 pen-lift servo to plot SVG vector graphics.",
    difficulty: "ADVANCED",
    buildTime: "SEMESTER",
    domain: "ROBOTICS",
    sourceType: "COMMUNITY",
    sourceSite: "Instructables",
    externalUrl: "https://www.instructables.com/",
    ...NATIVE_CONTENT["nema17-cnc-pen-plotter"],
    tags: ["cnc", "stepper", "nema17", "a4988", "plotter"],
    bom: [
      { componentSlug: "arduino-uno-r3" },
      { componentSlug: "stepper-nema-17", quantity: 2 },
      { componentSlug: "a4988-stepper-driver", quantity: 2 },
      { componentSlug: "sg90-servo", notes: "Pen lift Z-axis" },
    ],
  },
  {
    slug: "pan-tilt-laser-turret",
    title: "Dual-Servo Pan-Tilt Joystick Gimbal",
    summary:
      "Two-axis camera/sensor pan-tilt mount controlled smoothly with an analog joystick and zero-jitter servo filtering.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "ROBOTICS",
    sourceType: "COMMUNITY",
    sourceSite: "Last Minute Engineers",
    externalUrl: "https://lastminuteengineers.com/",
    ...NATIVE_CONTENT["pan-tilt-laser-turret"],
    tags: ["servo", "gimbal", "joystick", "pan-tilt"],
    bom: [
      { componentSlug: "arduino-uno-r3" },
      { componentSlug: "sg90-servo", quantity: 2 },
      { componentSlug: "joystick-module" },
      { componentSlug: "breadboard-830", isOptional: true },
    ],
  },
  {
    slug: "radar-scanner-oled",
    title: "Desktop Ultrasonic Radar Scanner",
    summary:
      "180-degree sweeping sonar mounted on an SG90 servo that plots detected object arcs in real time on a 0.96\" OLED.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "ROBOTICS",
    sourceType: "COMMUNITY",
    githubUrl: "https://github.com/robocraft-samples/oled-ultrasonic-radar",
    ...NATIVE_CONTENT["radar-scanner-oled"],
    tags: ["radar", "ultrasonic", "oled", "servo"],
    bom: [
      { componentSlug: "arduino-uno-r3" },
      { componentSlug: "hc-sr04-ultrasonic" },
      { componentSlug: "sg90-servo" },
      { componentSlug: "oled-096-i2c" },
    ],
  },
  {
    slug: "solar-tracker-dual-ldr",
    title: "Single-Axis Solar Panel Tracker",
    summary:
      "Automatic sun-tracking mount comparing two LDR photoresistors to orient a servo toward maximum light intensity.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "ROBOTICS",
    sourceType: "COMMUNITY",
    sourceSite: "Electronics Hub",
    externalUrl: "https://www.electronicshub.org/",
    ...NATIVE_CONTENT["solar-tracker-dual-ldr"],
    tags: ["solar", "ldr", "servo", "green-tech"],
    bom: [
      { componentSlug: "arduino-uno-r3" },
      { componentSlug: "ldr-photoresistor", quantity: 2 },
      { componentSlug: "sg90-servo" },
      { componentSlug: "resistor-kit" },
    ],
  },
  {
    slug: "hexapod-gait-controller",
    title: "6-Legged Walking Robot Gait Controller",
    summary:
      "Multi-servo walking platform synchronized via PCA9685 PWM driver implementing alternating tripod gait kinematics.",
    difficulty: "ADVANCED",
    buildTime: "SEMESTER",
    domain: "ROBOTICS",
    sourceType: "COMMUNITY",
    sourceSite: "Hackster.io",
    externalUrl: "https://www.hackster.io/",
    ...NATIVE_CONTENT["hexapod-gait-controller"],
    tags: ["hexapod", "pca9685", "walking-robot", "capstone"],
    bom: [
      { componentSlug: "esp32-devkit-v1" },
      { componentSlug: "pca9685-pwm-driver" },
      { componentSlug: "mg996r-servo", quantity: 6 },
      { componentSlug: "lm2596-buck-converter" },
      { componentSlug: "18650-battery-pack" },
    ],
  },

  // ========================
  // IOT & SENSOR NETWORKS (10)
  // ========================
  {
    slug: "smart-plant-automated-irrigation",
    title: "Smart Plant Automated Irrigation System",
    summary:
      "Soil moisture monitor that triggers a 5V submersible pump via relay when moisture drops below threshold and logs status over Wi-Fi.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "IOT",
    sourceType: "COMMUNITY",
    sourceSite: "Random Nerd Tutorials",
    externalUrl: "https://randomnerdtutorials.com/",
    ...NATIVE_CONTENT["smart-plant-automated-irrigation"],
    tags: ["iot", "irrigation", "soil-moisture", "esp32"],
    bom: [
      { componentSlug: "esp32-devkit-v1" },
      { componentSlug: "soil-moisture-sensor" },
      { componentSlug: "relay-5v-1ch" },
      { componentSlug: "mini-water-pump" },
      { componentSlug: "oled-096-i2c", isOptional: true },
    ],
  },
  {
    slug: "esp8266-live-oled-weather-station",
    title: "ESP8266 Live OLED Weather Station",
    summary:
      "Compact desktop weather node displaying indoor temperature, humidity, and OpenWeatherMap forecasts on a 0.96\" OLED.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "IOT",
    sourceType: "COMMUNITY",
    sourceSite: "Random Nerd Tutorials",
    externalUrl: "https://randomnerdtutorials.com/",
    ...NATIVE_CONTENT["esp8266-live-oled-weather-station"],
    tags: ["esp8266", "weather", "oled", "iot"],
    bom: [
      { componentSlug: "esp8266-nodemcu" },
      { componentSlug: "dht11-temp-humidity" },
      { componentSlug: "oled-096-i2c" },
      { componentSlug: "breadboard-830", isOptional: true },
    ],
  },
  {
    slug: "mqtt-industrial-temp-monitor",
    title: "MQTT Multi-Zone Temperature & Pressure Node",
    summary:
      "Low-power ESP32 telemetry node publishing BME280 readings over MQTT to a live Grafana/Home Assistant dashboard.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "IOT",
    sourceType: "COMMUNITY",
    sourceSite: "Hackster.io",
    externalUrl: "https://www.hackster.io/",
    ...NATIVE_CONTENT["mqtt-industrial-temp-monitor"],
    tags: ["mqtt", "bme280", "esp32", "telemetry"],
    bom: [
      { componentSlug: "esp32-devkit-v1" },
      { componentSlug: "bme280-env-sensor" },
      { componentSlug: "tp4056-charger" },
      { componentSlug: "18650-battery-pack" },
    ],
  },
  {
    slug: "esp32-web-dashboard-dht22",
    title: "ESP32 Async Web Server Climate Monitor",
    summary:
      "Responsive local web dashboard served directly from ESP32 flash memory with live temperature and humidity charts.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "IOT",
    sourceType: "COMMUNITY",
    sourceSite: "Random Nerd Tutorials",
    externalUrl: "https://randomnerdtutorials.com/esp32-dht11-dht22-temperature-humidity-web-server-arduino-ide/",
    ...NATIVE_CONTENT["esp32-web-dashboard-dht22"],
    tags: ["esp32", "web-server", "dht22", "charts"],
    bom: [
      { componentSlug: "esp32-devkit-v1" },
      { componentSlug: "dht22-am2302" },
      { componentSlug: "resistor-kit" },
      { componentSlug: "breadboard-830", isOptional: true },
    ],
  },
  {
    slug: "iot-air-quality-gas-alert",
    title: "Wi-Fi Smoke & LPG Leak Alert System",
    summary:
      "MQ-2 gas sensor node that sounds a local piezo buzzer and pushes instant webhook notifications when PPM spikes.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKEND",
    domain: "IOT",
    sourceType: "COMMUNITY",
    sourceSite: "Circuit Digest",
    externalUrl: "https://circuitdigest.com/",
    ...NATIVE_CONTENT["iot-air-quality-gas-alert"],
    tags: ["mq2", "safety", "iot", "esp8266"],
    bom: [
      { componentSlug: "esp8266-nodemcu" },
      { componentSlug: "mq2-gas-sensor" },
      { componentSlug: "active-buzzer" },
      { componentSlug: "led-5mm-pack", isOptional: true },
    ],
  },
  {
    slug: "smart-water-tank-level-monitor",
    title: "Ultrasonic Water Tank Level Telemetry",
    summary:
      "Non-contact HC-SR04 tank depth gauge with OLED percentage bar and automatic pump cut-off relay.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "IOT",
    sourceType: "COMMUNITY",
    sourceSite: "Instructables",
    externalUrl: "https://www.instructables.com/",
    ...NATIVE_CONTENT["smart-water-tank-level-monitor"],
    tags: ["ultrasonic", "water-level", "relay", "esp32"],
    bom: [
      { componentSlug: "esp32-devkit-v1" },
      { componentSlug: "hc-sr04-ultrasonic" },
      { componentSlug: "oled-096-i2c" },
      { componentSlug: "relay-5v-1ch" },
    ],
  },
  {
    slug: "pico-w-ntp-desk-clock",
    title: "RP2040 Wi-Fi NTP Clock & Room Thermometer",
    summary:
      "Auto-syncing internet clock and indoor climate display built with Raspberry Pi Pico and an I2C 16x2 LCD.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "IOT",
    sourceType: "COMMUNITY",
    sourceSite: "Raspberry Pi Projects",
    externalUrl: "https://projects.raspberrypi.org/",
    ...NATIVE_CONTENT["pico-w-ntp-desk-clock"],
    tags: ["pico", "ntp", "lcd", "clock"],
    bom: [
      { componentSlug: "raspberry-pi-pico" },
      { componentSlug: "lcd-16x2-i2c" },
      { componentSlug: "dht11-temp-humidity" },
    ],
  },
  {
    slug: "smart-greenhouse-controller",
    title: "Automated Greenhouse Climate & Irrigation Hub",
    summary:
      "Full-semester IoT node regulating soil hydration, vent servo angle, and ambient temperature with local LCD + cloud logging.",
    difficulty: "ADVANCED",
    buildTime: "SEMESTER",
    domain: "IOT",
    sourceType: "COMMUNITY",
    sourceSite: "Hackster.io",
    externalUrl: "https://www.hackster.io/",
    ...NATIVE_CONTENT["smart-greenhouse-controller"],
    tags: ["greenhouse", "iot", "automation", "capstone"],
    bom: [
      { componentSlug: "esp32-devkit-v1" },
      { componentSlug: "bme280-env-sensor" },
      { componentSlug: "soil-moisture-sensor" },
      { componentSlug: "sg90-servo" },
      { componentSlug: "relay-5v-1ch" },
      { componentSlug: "mini-water-pump" },
      { componentSlug: "lcd-16x2-i2c" },
    ],
  },
  {
    slug: "battery-powered-door-sensor",
    title: "Deep-Sleep Li-Ion Wi-Fi Door Sensor",
    summary:
      "Ultra-low-power ESP32 node powered by a TP4056 + 18650 cell that wakes on magnetic/button trigger to send alerts.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "IOT",
    sourceType: "COMMUNITY",
    sourceSite: "Random Nerd Tutorials",
    externalUrl: "https://randomnerdtutorials.com/",
    ...NATIVE_CONTENT["battery-powered-door-sensor"],
    tags: ["deep-sleep", "battery", "tp4056", "esp32"],
    bom: [
      { componentSlug: "esp32-devkit-v1" },
      { componentSlug: "tactile-pushbutton" },
      { componentSlug: "tp4056-charger" },
      { componentSlug: "18650-battery-pack" },
    ],
  },
  {
    slug: "smart-parking-lot-counter",
    title: "IoT Smart Parking Slot Availability Board",
    summary:
      "Dual-IR bay occupancy detector updating a 16x2 LCD gate counter and raising a barrier servo when slots are open.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "IOT",
    sourceType: "COMMUNITY",
    sourceSite: "Arduino Project Hub",
    externalUrl: "https://projecthub.arduino.cc/",
    ...NATIVE_CONTENT["smart-parking-lot-counter"],
    tags: ["parking", "ir-sensor", "servo", "lcd"],
    bom: [
      { componentSlug: "arduino-uno-r3" },
      { componentSlug: "ir-line-sensor", quantity: 2 },
      { componentSlug: "sg90-servo" },
      { componentSlug: "lcd-16x2-i2c" },
    ],
  },

  // ========================
  // HOME AUTOMATION & SECURITY (9)
  // ========================
  {
    slug: "rfid-solenoid-smart-door-lock",
    title: "RFID Solenoid Smart Door Lock System",
    summary:
      "13.56MHz RC522 keycard access controller driving a 12V solenoid deadbolt with status buzzer and LCD feedback.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "HOME_AUTOMATION",
    sourceType: "COMMUNITY",
    sourceSite: "Last Minute Engineers",
    externalUrl: "https://lastminuteengineers.com/",
    ...NATIVE_CONTENT["rfid-solenoid-smart-door-lock"],
    tags: ["rfid", "rc522", "door-lock", "security"],
    bom: [
      { componentSlug: "arduino-uno-r3" },
      { componentSlug: "rc522-rfid" },
      { componentSlug: "relay-5v-1ch" },
      { componentSlug: "solenoid-lock-12v" },
      { componentSlug: "lcd-16x2-i2c", isOptional: true },
      { componentSlug: "active-buzzer", isOptional: true },
    ],
  },
  {
    slug: "bluetooth-smart-home-relay",
    title: "Bluetooth Smart Home Appliance Relay Controller",
    summary:
      "Control desk lamps or fans wirelessly from your phone using an HC-05 Bluetooth module and isolated 5V relay.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "HOME_AUTOMATION",
    sourceType: "COMMUNITY",
    sourceSite: "Instructables",
    externalUrl: "https://www.instructables.com/",
    ...NATIVE_CONTENT["bluetooth-smart-home-relay"],
    tags: ["bluetooth", "relay", "home-automation", "hc-05"],
    bom: [
      { componentSlug: "arduino-uno-r3" },
      { componentSlug: "hc05-bluetooth" },
      { componentSlug: "relay-5v-1ch" },
    ],
  },
  {
    slug: "motion-activated-security-alarm",
    title: "PIR Motion-Activated Security Alarm",
    summary:
      "Hallway intrusion detector using an HC-SR501 PIR sensor, piezo siren, and flashing status LEDs.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "HOME_AUTOMATION",
    sourceType: "COMMUNITY",
    sourceSite: "Arduino Project Hub",
    externalUrl: "https://projecthub.arduino.cc/",
    ...NATIVE_CONTENT["motion-activated-security-alarm"],
    tags: ["pir", "alarm", "security", "beginner"],
    bom: [
      { componentSlug: "arduino-uno-r3" },
      { componentSlug: "pir-hc-sr501" },
      { componentSlug: "active-buzzer" },
      { componentSlug: "led-5mm-pack" },
      { componentSlug: "resistor-kit" },
    ],
  },
  {
    slug: "wifi-smart-plug-esp8266",
    title: "ESP8266 Wi-Fi Web-Controlled Smart Relay",
    summary:
      "Browser-toggled AC/DC load switch with physical manual override pushbutton and state persistence.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "HOME_AUTOMATION",
    sourceType: "COMMUNITY",
    sourceSite: "Random Nerd Tutorials",
    externalUrl: "https://randomnerdtutorials.com/",
    ...NATIVE_CONTENT["wifi-smart-plug-esp8266"],
    tags: ["smart-plug", "esp8266", "relay", "wifi"],
    bom: [
      { componentSlug: "esp8266-nodemcu" },
      { componentSlug: "relay-5v-1ch" },
      { componentSlug: "tactile-pushbutton" },
    ],
  },
  {
    slug: "automated-window-blinds-stepper",
    title: "Light-Sensing Automated Window Blinds",
    summary:
      "28BYJ-48 stepper motor controller that opens or closes blinds at sunrise/sunset based on LDR ambient light.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "HOME_AUTOMATION",
    sourceType: "COMMUNITY",
    sourceSite: "Hackster.io",
    externalUrl: "https://www.hackster.io/",
    ...NATIVE_CONTENT["automated-window-blinds-stepper"],
    tags: ["blinds", "stepper", "ldr", "home-automation"],
    bom: [
      { componentSlug: "esp32-devkit-v1" },
      { componentSlug: "stepper-28byj-48" },
      { componentSlug: "uln2003-driver" },
      { componentSlug: "ldr-photoresistor" },
      { componentSlug: "resistor-kit" },
    ],
  },
  {
    slug: "ambient-neopixel-desk-lamp",
    title: "Wi-Fi Addressable WS2812B Desk Lamp",
    summary:
      "ESP32-driven NeoPixel mood light with rotary potentiometer brightness dimming and web color picker.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "HOME_AUTOMATION",
    sourceType: "COMMUNITY",
    sourceSite: "Instructables",
    externalUrl: "https://www.instructables.com/",
    ...NATIVE_CONTENT["ambient-neopixel-desk-lamp"],
    tags: ["ws2812b", "neopixel", "lamp", "esp32"],
    bom: [
      { componentSlug: "esp32-devkit-v1" },
      { componentSlug: "neopixel-ws2812b" },
      { componentSlug: "potentiometer-10k", isOptional: true },
      { componentSlug: "resistor-kit" },
    ],
  },
  {
    slug: "rfid-attendance-logger-oled",
    title: "RFID Classroom Attendance Terminal",
    summary:
      "Scan student RFID tags to log attendance timestamps over Wi-Fi with instant confirmation on an OLED screen.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "HOME_AUTOMATION",
    sourceType: "COMMUNITY",
    sourceSite: "Circuit Digest",
    externalUrl: "https://circuitdigest.com/",
    ...NATIVE_CONTENT["rfid-attendance-logger-oled"],
    tags: ["rfid", "attendance", "esp32", "oled"],
    bom: [
      { componentSlug: "esp32-devkit-v1" },
      { componentSlug: "rc522-rfid" },
      { componentSlug: "oled-096-i2c" },
      { componentSlug: "active-buzzer" },
    ],
  },
  {
    slug: "pir-hallway-nightlight-neopixel",
    title: "Motion-Triggered Soft Fade Nightlight",
    summary:
      "Warm WS2812B under-bed strip that fades in smoothly when PIR detects footsteps in a dark room (LDR gated).",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "HOME_AUTOMATION",
    sourceType: "COMMUNITY",
    sourceSite: "Arduino Project Hub",
    externalUrl: "https://projecthub.arduino.cc/",
    ...NATIVE_CONTENT["pir-hallway-nightlight-neopixel"],
    tags: ["nightlight", "pir", "ws2812b", "ldr"],
    bom: [
      { componentSlug: "arduino-nano" },
      { componentSlug: "pir-hc-sr501" },
      { componentSlug: "neopixel-ws2812b" },
      { componentSlug: "ldr-photoresistor" },
    ],
  },
  {
    slug: "auto-pet-feeder-servo",
    title: "Timed & Remote Servo Pet Feeder",
    summary:
      "Scheduled portion dispenser using a high-torque MG996R servo auger/gate triggered via Wi-Fi or manual button.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "HOME_AUTOMATION",
    sourceType: "COMMUNITY",
    sourceSite: "Instructables",
    externalUrl: "https://www.instructables.com/",
    ...NATIVE_CONTENT["auto-pet-feeder-servo"],
    tags: ["pet-feeder", "servo", "esp8266", "automation"],
    bom: [
      { componentSlug: "esp8266-nodemcu" },
      { componentSlug: "mg996r-servo" },
      { componentSlug: "tactile-pushbutton" },
      { componentSlug: "oled-096-i2c", isOptional: true },
    ],
  },

  // ========================
  // COMPUTER VISION (5)
  // ========================
  {
    slug: "esp32-cam-face-doorbell",
    title: "ESP32-CAM Smart Wi-Fi Video Doorbell",
    summary:
      "Pushbutton-triggered doorbell that captures a snapshot, rings a local buzzer, and sends a photo alert over Wi-Fi.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "COMPUTER_VISION",
    sourceType: "COMMUNITY",
    sourceSite: "Random Nerd Tutorials",
    externalUrl: "https://randomnerdtutorials.com/",
    ...NATIVE_CONTENT["esp32-cam-face-doorbell"],
    tags: ["esp32-cam", "doorbell", "camera", "iot"],
    bom: [
      { componentSlug: "esp32-cam" },
      { componentSlug: "tactile-pushbutton" },
      { componentSlug: "active-buzzer" },
      { componentSlug: "lm2596-buck-converter" },
    ],
  },
  {
    slug: "esp32-cam-pir-security-cam",
    title: "Motion-Triggered ESP32-CAM Security Snapshots",
    summary:
      "Low-idle-power security camera that wakes on PIR motion to capture and stream intruder frames.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "COMPUTER_VISION",
    sourceType: "COMMUNITY",
    sourceSite: "Random Nerd Tutorials",
    externalUrl: "https://randomnerdtutorials.com/esp32-cam-pir-motion-detector-photo-capture/",
    ...NATIVE_CONTENT["esp32-cam-pir-security-cam"],
    tags: ["esp32-cam", "pir", "security", "vision"],
    bom: [
      { componentSlug: "esp32-cam" },
      { componentSlug: "pir-hc-sr501" },
      { componentSlug: "tp4056-charger", isOptional: true },
    ],
  },
  {
    slug: "esp32-cam-face-recognition-lock",
    title: "Face-Recognition Smart Lock with ESP32-CAM",
    summary:
      "On-device face detection & recognition on ESP32-CAM that actuates a 12V solenoid lock when an enrolled user is matched.",
    difficulty: "ADVANCED",
    buildTime: "SEMESTER",
    domain: "COMPUTER_VISION",
    sourceType: "COMMUNITY",
    sourceSite: "Circuit Digest",
    externalUrl: "https://circuitdigest.com/",
    ...NATIVE_CONTENT["esp32-cam-face-recognition-lock"],
    tags: ["face-recognition", "esp32-cam", "solenoid", "security"],
    bom: [
      { componentSlug: "esp32-cam" },
      { componentSlug: "relay-5v-1ch" },
      { componentSlug: "solenoid-lock-12v" },
      { componentSlug: "lm2596-buck-converter" },
    ],
  },
  {
    slug: "esp32-s3-edge-object-detector",
    title: "Edge Impulse TinyML Object Detector",
    summary:
      "Run quantized image classification directly on an ESP32-S3 with live inference confidence output on an OLED display.",
    difficulty: "ADVANCED",
    buildTime: "SEMESTER",
    domain: "COMPUTER_VISION",
    sourceType: "COMMUNITY",
    sourceSite: "Edge Impulse Docs",
    externalUrl: "https://docs.edgeimpulse.com/",
    ...NATIVE_CONTENT["esp32-s3-edge-object-detector"],
    tags: ["tinyml", "esp32-s3", "edge-ai", "computer-vision"],
    bom: [
      { componentSlug: "esp32-s3-devkit" },
      { componentSlug: "oled-096-i2c" },
      { componentSlug: "tactile-pushbutton", isOptional: true },
    ],
  },
  {
    slug: "pan-tilt-camera-gimbal-cam",
    title: "Wi-Fi Pan-Tilt Camera Turret",
    summary:
      "Remote-aimed ESP32-CAM mounted on two SG90 servos with a live web video stream and pan/tilt sliders.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "COMPUTER_VISION",
    sourceType: "COMMUNITY",
    sourceSite: "Random Nerd Tutorials",
    externalUrl: "https://randomnerdtutorials.com/esp32-cam-pan-and-tilt-2-axis/",
    ...NATIVE_CONTENT["pan-tilt-camera-gimbal-cam"],
    tags: ["esp32-cam", "pan-tilt", "servo", "streaming"],
    bom: [
      { componentSlug: "esp32-cam" },
      { componentSlug: "sg90-servo", quantity: 2 },
      { componentSlug: "lm2596-buck-converter" },
    ],
  },

  // ========================
  // SENSOR SYSTEMS (6)
  // ========================
  {
    slug: "digital-spirit-level-mpu6050",
    title: "Digital Spirit Level & Tilt Inclinometer",
    summary:
      "Pocket-sized pitch/roll level using an MPU6050 IMU and 0.96\" OLED with zero-calibration button.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "SENSOR_SYSTEMS",
    sourceType: "COMMUNITY",
    sourceSite: "Last Minute Engineers",
    externalUrl: "https://lastminuteengineers.com/",
    ...NATIVE_CONTENT["digital-spirit-level-mpu6050"],
    tags: ["mpu6050", "imu", "oled", "inclinometer"],
    bom: [
      { componentSlug: "arduino-nano" },
      { componentSlug: "mpu6050-imu" },
      { componentSlug: "oled-096-i2c" },
      { componentSlug: "tactile-pushbutton", isOptional: true },
    ],
  },
  {
    slug: "ultrasonic-tape-measure-lcd",
    title: "Digital Ultrasonic Tape Measure",
    summary:
      "Handheld distance meter displaying centimeters and inches on a 16x2 I2C LCD with hold/freeze button.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "SENSOR_SYSTEMS",
    sourceType: "COMMUNITY",
    sourceSite: "Arduino Project Hub",
    externalUrl: "https://projecthub.arduino.cc/",
    ...NATIVE_CONTENT["ultrasonic-tape-measure-lcd"],
    tags: ["ultrasonic", "lcd", "measurement", "beginner"],
    bom: [
      { componentSlug: "arduino-uno-r3" },
      { componentSlug: "hc-sr04-ultrasonic" },
      { componentSlug: "lcd-16x2-i2c" },
      { componentSlug: "tactile-pushbutton" },
    ],
  },
  {
    slug: "reaction-time-tester-lcd",
    title: "LED & Button Reaction Time Game",
    summary:
      "Measure human visual reflex speed in milliseconds using randomized LED cues, tactile buttons, and a 16x2 LCD scoreboard.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "SENSOR_SYSTEMS",
    sourceType: "COMMUNITY",
    sourceSite: "Arduino Project Hub",
    externalUrl: "https://projecthub.arduino.cc/",
    ...NATIVE_CONTENT["reaction-time-tester-lcd"],
    tags: ["game", "lcd", "beginner", "timing"],
    bom: [
      { componentSlug: "arduino-uno-r3" },
      { componentSlug: "lcd-16x2-i2c" },
      { componentSlug: "tactile-pushbutton", quantity: 2 },
      { componentSlug: "led-5mm-pack" },
      { componentSlug: "resistor-kit" },
    ],
  },
  {
    slug: "barometric-altimeter-bme280",
    title: "Portable Barometric Altimeter & Variometer",
    summary:
      "High-precision BME280 altitude and vertical-speed logger powered by a rechargeable 18650 Li-Ion pack.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "SENSOR_SYSTEMS",
    sourceType: "COMMUNITY",
    sourceSite: "Hackster.io",
    externalUrl: "https://www.hackster.io/",
    ...NATIVE_CONTENT["barometric-altimeter-bme280"],
    tags: ["bme280", "altimeter", "oled", "portable"],
    bom: [
      { componentSlug: "esp32-devkit-v1" },
      { componentSlug: "bme280-env-sensor" },
      { componentSlug: "oled-096-i2c" },
      { componentSlug: "tp4056-charger" },
      { componentSlug: "18650-battery-pack" },
    ],
  },
  {
    slug: "air-mouse-mpu6050-ble",
    title: "Bluetooth Gyro Air-Mouse & Presenter",
    summary:
      "Turn an ESP32 and MPU6050 into a wireless BLE HID air-mouse and slide clicker for laptops.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "SENSOR_SYSTEMS",
    sourceType: "COMMUNITY",
    sourceSite: "Instructables",
    externalUrl: "https://www.instructables.com/",
    ...NATIVE_CONTENT["air-mouse-mpu6050-ble"],
    tags: ["ble", "hid", "mpu6050", "esp32"],
    bom: [
      { componentSlug: "esp32-devkit-v1" },
      { componentSlug: "mpu6050-imu" },
      { componentSlug: "tactile-pushbutton", quantity: 2 },
      { componentSlug: "tp4056-charger", isOptional: true },
    ],
  },
  {
    slug: "servo-analog-dial-thermometer",
    title: "Retro Analog Dial Servo Thermometer",
    summary:
      "Mechanical pointer gauge driven by an SG90 servo that sweeps across a printed temperature scale using a DHT11 sensor.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "SENSOR_SYSTEMS",
    sourceType: "COMMUNITY",
    sourceSite: "Instructables",
    externalUrl: "https://www.instructables.com/",
    ...NATIVE_CONTENT["servo-analog-dial-thermometer"],
    tags: ["servo", "dht11", "gauge", "weekend"],
    bom: [
      { componentSlug: "arduino-uno-r3" },
      { componentSlug: "dht11-temp-humidity" },
      { componentSlug: "sg90-servo" },
    ],
  },

  // ========================
  // WEARABLES & HEALTH (3)
  // ========================
  {
    slug: "wearable-heart-rate-spo2-monitor",
    title: "Wearable Heart Rate & SpO2 OLED Monitor",
    summary:
      "Compact MAX30102 optical pulse oximeter showing live BPM and blood-oxygen readings on a 0.96\" OLED.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "WEARABLES",
    sourceType: "COMMUNITY",
    githubUrl: "https://github.com/robocraft-samples/max30102-oled-pulse",
    ...NATIVE_CONTENT["wearable-heart-rate-spo2-monitor"],
    tags: ["wearable", "health", "max30102", "oled", "esp32"],
    bom: [
      { componentSlug: "esp32-devkit-v1" },
      { componentSlug: "max30102-pulse-ox" },
      { componentSlug: "oled-096-i2c" },
      {
        componentSlug: "tp4056-charger",
        isOptional: true,
        notes: "Battery build only: charges a protected 1S 3.7 V LiPo, never a 2S pack",
      },
    ],
  },
  {
    slug: "posture-corrector-imu-buzzer",
    title: "Wearable Slouch & Posture Alert Clip",
    summary:
      "Collar-mounted Arduino Nano + MPU6050 that tracks thoracic tilt angle and gently buzzes when poor posture persists.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "WEARABLES",
    sourceType: "COMMUNITY",
    sourceSite: "Hackster.io",
    externalUrl: "https://www.hackster.io/",
    ...NATIVE_CONTENT["posture-corrector-imu-buzzer"],
    tags: ["wearable", "posture", "mpu6050", "buzzer"],
    bom: [
      { componentSlug: "arduino-nano" },
      { componentSlug: "mpu6050-imu" },
      { componentSlug: "active-buzzer" },
      { componentSlug: "tp4056-charger", isOptional: true },
    ],
  },
  {
    slug: "pedometer-step-counter-watch",
    title: "DIY Wristband Step Counter & OLED Watch",
    summary:
      "Accelerometer-based step-detection algorithm running on ESP32 with rechargeable Li-Ion power and OLED step readout.",
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "WEARABLES",
    sourceType: "COMMUNITY",
    sourceSite: "Instructables",
    externalUrl: "https://www.instructables.com/",
    ...NATIVE_CONTENT["pedometer-step-counter-watch"],
    tags: ["pedometer", "wearable", "mpu6050", "oled"],
    bom: [
      { componentSlug: "esp32-devkit-v1" },
      { componentSlug: "mpu6050-imu" },
      { componentSlug: "oled-096-i2c" },
      { componentSlug: "tp4056-charger" },
    ],
  },
];
