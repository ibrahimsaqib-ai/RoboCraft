import { ComponentCategory } from "@prisma/client";

export interface SeedComponent {
  slug: string;
  name: string;
  category: ComponentCategory;
  aliases: string[];
  equivalentGroup?: string;
  isCommonPassive?: boolean;
}

export const SEED_COMPONENTS: SeedComponent[] = [
  // Microcontrollers & Processing Boards (MCU)
  {
    slug: "arduino-uno-r3",
    name: "Arduino Uno R3",
    category: "MCU",
    aliases: ["Arduino Uno", "Uno R3", "ATmega328P Uno", "Elegoo Uno R3"],
    equivalentGroup: "MCU_8BIT_ATMEGA",
  },
  {
    slug: "arduino-nano",
    name: "Arduino Nano (ATmega328P)",
    category: "MCU",
    aliases: ["Arduino Nano", "Nano V3", "ATmega328P Nano"],
    equivalentGroup: "MCU_8BIT_ATMEGA",
  },
  {
    slug: "arduino-mega-2560",
    name: "Arduino Mega 2560",
    category: "MCU",
    aliases: ["Mega 2560", "ATmega2560"],
  },
  {
    slug: "esp32-devkit-v1",
    name: "ESP32 DevKit V1",
    category: "MCU",
    aliases: ["ESP32", "ESP-WROOM-32", "NodeMCU-32S", "ESP32 Dev Board"],
    equivalentGroup: "MCU_ESP32_30PIN",
  },
  {
    slug: "esp32-s3-devkit",
    name: "ESP32-S3 DevKit",
    category: "MCU",
    aliases: ["ESP32-S3", "ESP32 S3 N16R8"],
  },
  {
    slug: "esp32-cam",
    name: "ESP32-CAM (OV2640)",
    category: "MCU",
    aliases: ["ESP32 CAM", "AI-Thinker ESP32-CAM"],
  },
  {
    slug: "esp8266-nodemcu",
    name: "ESP8266 NodeMCU",
    category: "MCU",
    aliases: ["NodeMCU", "ESP8266", "ESP-12E", "Wemos D1 Mini"],
    equivalentGroup: "MCU_ESP8266",
  },
  {
    slug: "raspberry-pi-pico",
    name: "Raspberry Pi Pico",
    category: "MCU",
    aliases: ["RPi Pico", "RP2040", "Pico W"],
  },

  // Sensors (SENSOR)
  {
    slug: "hc-sr04-ultrasonic",
    name: "HC-SR04 Ultrasonic Sensor",
    category: "SENSOR",
    aliases: ["HC-SR04", "Ultrasonic Distance Sensor", "Sonar Sensor"],
  },
  {
    slug: "dht11-temp-humidity",
    name: "DHT11 Temp & Humidity Sensor",
    category: "SENSOR",
    aliases: ["DHT11", "Temperature Humidity Module"],
    equivalentGroup: "SENSOR_DHT_TEMP_HUM",
  },
  {
    slug: "dht22-am2302",
    name: "DHT22 (AM2302) Temp & Humidity",
    category: "SENSOR",
    aliases: ["DHT22", "AM2302"],
    equivalentGroup: "SENSOR_DHT_TEMP_HUM",
  },
  {
    slug: "bme280-env-sensor",
    name: "BME280 Pressure/Temp/Humidity",
    category: "SENSOR",
    aliases: ["BME280", "BMP280"],
  },
  {
    slug: "mpu6050-imu",
    name: "MPU6050 6-Axis IMU",
    category: "SENSOR",
    aliases: ["MPU6050", "GY-521", "Accelerometer Gyroscope"],
  },
  {
    slug: "ir-line-sensor",
    name: "IR Obstacle / Line Tracking Sensor",
    category: "SENSOR",
    aliases: ["TCRT5000", "IR Line Follower Sensor", "IR Proximity Sensor"],
  },
  {
    slug: "pir-hc-sr501",
    name: "HC-SR501 PIR Motion Sensor",
    category: "SENSOR",
    aliases: ["PIR Sensor", "HC-SR501", "Motion Detector"],
  },
  {
    slug: "soil-moisture-sensor",
    name: "Capacitive Soil Moisture Sensor",
    category: "SENSOR",
    aliases: ["Soil Moisture Sensor", "Plant Moisture Probe"],
  },
  {
    slug: "rc522-rfid",
    name: "RC522 RFID Reader Module",
    category: "SENSOR",
    aliases: ["MFRC522", "RFID RC522", "13.56MHz RFID"],
  },
  {
    slug: "ldr-photoresistor",
    name: "LDR Photoresistor",
    category: "SENSOR",
    aliases: ["LDR", "Light Dependent Resistor", "Photoresistor"],
    isCommonPassive: true,
  },
  {
    slug: "mq2-gas-sensor",
    name: "MQ-2 Smoke & Gas Sensor",
    category: "SENSOR",
    aliases: ["MQ2", "MQ-2", "Gas Sensor"],
  },
  {
    slug: "joystick-module",
    name: "KY-023 Dual-Axis Joystick",
    category: "SENSOR",
    aliases: ["PS2 Joystick", "Analog Joystick", "KY-023"],
  },
  {
    slug: "max30102-pulse-ox",
    name: "MAX30102 Heart Rate & SpO2 Sensor",
    category: "SENSOR",
    aliases: ["MAX30102", "MAX30100", "Pulse Oximeter"],
  },

  // Motors & Actuators (ACTUATOR)
  {
    slug: "sg90-servo",
    name: "SG90 Micro Servo",
    category: "ACTUATOR",
    aliases: ["SG90", "Micro Servo 9g", "MG90S"],
    equivalentGroup: "ACTUATOR_MICRO_SERVO",
  },
  {
    slug: "mg996r-servo",
    name: "MG996R High-Torque Servo",
    category: "ACTUATOR",
    aliases: ["MG996R", "MG995", "Standard Servo"],
  },
  {
    slug: "dc-tt-motor",
    name: "TT Gear DC Motor + Wheel",
    category: "ACTUATOR",
    aliases: ["TT Motor", "Yellow DC Gear Motor", "BO Motor"],
  },
  {
    slug: "stepper-28byj-48",
    name: "28BYJ-48 Stepper Motor",
    category: "ACTUATOR",
    aliases: ["28BYJ-48", "5V Stepper Motor"],
  },
  {
    slug: "stepper-nema-17",
    name: "NEMA 17 Stepper Motor",
    category: "ACTUATOR",
    aliases: ["NEMA 17", "17HS4401"],
  },
  {
    slug: "relay-5v-1ch",
    name: "5V Single-Channel Relay Module",
    category: "ACTUATOR",
    aliases: ["5V Relay", "1-Channel Relay", "Relay Module"],
  },
  {
    slug: "mini-water-pump",
    name: "5V Mini Submersible Water Pump",
    category: "ACTUATOR",
    aliases: ["5V Water Pump", "Mini Pump"],
  },
  {
    slug: "solenoid-lock-12v",
    name: "12V Solenoid Door Lock",
    category: "ACTUATOR",
    aliases: ["Solenoid Lock", "Electric Door Lock"],
  },
  {
    slug: "active-buzzer",
    name: "5V Active/Passive Buzzer",
    category: "ACTUATOR",
    aliases: ["Piezo Buzzer", "5V Buzzer", "KY-012"],
    isCommonPassive: true,
  },

  // Drivers & Power Management (DRIVER / POWER)
  {
    slug: "l298n-motor-driver",
    name: "L298N Dual H-Bridge Motor Driver",
    category: "DRIVER",
    aliases: ["L298N", "L298N Motor Driver", "Dual H-Bridge"],
    equivalentGroup: "DRIVER_DUAL_DC_HBRIDGE",
  },
  {
    slug: "tb6612fng-driver",
    name: "TB6612FNG Dual Motor Driver",
    category: "DRIVER",
    aliases: ["TB6612FNG", "TB6612"],
    equivalentGroup: "DRIVER_DUAL_DC_HBRIDGE",
  },
  {
    slug: "uln2003-driver",
    name: "ULN2003 Stepper Driver Board",
    category: "DRIVER",
    aliases: ["ULN2003", "28BYJ-48 Driver"],
  },
  {
    slug: "a4988-stepper-driver",
    name: "A4988 Stepper Motor Driver",
    category: "DRIVER",
    aliases: ["A4988", "DRV8825"],
  },
  {
    slug: "pca9685-pwm-driver",
    name: "PCA9685 16-Channel PWM Servo Driver",
    category: "DRIVER",
    aliases: ["PCA9685", "16-Ch Servo Shield"],
  },
  {
    slug: "tp4056-charger",
    name: "TP4056 Li-Ion Battery Charger",
    category: "POWER",
    aliases: ["TP4056", "18650 Charger Module"],
  },
  {
    slug: "lm2596-buck-converter",
    name: "LM2596 DC-DC Buck Converter",
    category: "POWER",
    aliases: ["LM2596", "Step-Down Voltage Regulator"],
  },
  {
    slug: "18650-battery-pack",
    name: "18650 Li-Ion Battery + Holder (2S)",
    category: "POWER",
    aliases: ["18650 Pack", "7.4V Li-Ion Battery", "9V Battery Pack"],
  },

  // Displays & Wireless Modules (DISPLAY)
  {
    slug: "lcd-16x2-i2c",
    name: '16x2 Character LCD (I2C)',
    category: "DISPLAY",
    aliases: ["1602 LCD", "16x2 LCD", "I2C LCD"],
  },
  {
    slug: "oled-096-i2c",
    name: '0.96" OLED Display (SSD1306 I2C)',
    category: "DISPLAY",
    aliases: ["SSD1306", '0.96" OLED', "I2C OLED"],
  },
  {
    slug: "hc05-bluetooth",
    name: "HC-05 Bluetooth Module",
    category: "DISPLAY",
    aliases: ["HC-05", "HC-06", "Bluetooth Serial"],
  },
  {
    slug: "neopixel-ws2812b",
    name: "WS2812B Addressable RGB LED Strip/Ring",
    category: "DISPLAY",
    aliases: ["WS2812B", "NeoPixel", "RGB LED Ring"],
  },

  // Passive & Miscellaneous (MISC)
  {
    slug: "breadboard-830",
    name: "Solderless Breadboard (400/830 pt)",
    category: "MISC",
    aliases: ["Breadboard", "830-Point Breadboard", "400-Point Breadboard"],
    isCommonPassive: true,
  },
  {
    slug: "jumper-wires",
    name: "Jumper Wires Pack (M-M / M-F)",
    category: "MISC",
    aliases: ["Jumper Wires", "Dupont Wires"],
    isCommonPassive: true,
  },
  {
    slug: "resistor-kit",
    name: "Assorted Resistors (220Ω, 1kΩ, 10kΩ)",
    category: "MISC",
    aliases: ["10k Resistor", "220 Ohm Resistor", "Resistors"],
    isCommonPassive: true,
  },
  {
    slug: "led-5mm-pack",
    name: "5mm Standard LEDs",
    category: "MISC",
    aliases: ["LED", "Red LED", "Green LED", "Status LED"],
    isCommonPassive: true,
  },
  {
    slug: "tactile-pushbutton",
    name: "Tactile Pushbutton Switch",
    category: "MISC",
    aliases: ["Push Button", "Momentary Switch"],
    isCommonPassive: true,
  },
  {
    slug: "potentiometer-10k",
    name: "10kΩ Rotary Potentiometer",
    category: "MISC",
    aliases: ["Potentiometer", "10k Pot"],
    isCommonPassive: true,
  },
];
