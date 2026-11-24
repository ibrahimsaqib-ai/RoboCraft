export interface SeedKit {
  slug: string;
  name: string;
  description: string;
  componentSlugs: string[];
}

export const SEED_KITS: SeedKit[] = [
  {
    slug: "arduino-uno-super-starter-kit",
    name: "Arduino Uno Super Starter Kit",
    description:
      "Standard undergraduate starter kit (Elegoo/Arduino Uno R3 + core sensors, servo, LCD, and passives).",
    componentSlugs: [
      "arduino-uno-r3",
      "hc-sr04-ultrasonic",
      "dht11-temp-humidity",
      "sg90-servo",
      "stepper-28byj-48",
      "uln2003-driver",
      "lcd-16x2-i2c",
      "joystick-module",
      "ldr-photoresistor",
      "active-buzzer",
      "relay-5v-1ch",
      "breadboard-830",
      "jumper-wires",
      "resistor-kit",
      "led-5mm-pack",
      "tactile-pushbutton",
      "potentiometer-10k",
    ],
  },
  {
    slug: "esp32-iot-sensor-kit",
    name: "ESP32 Wi-Fi & IoT Starter Kit",
    description:
      "Connected IoT kit with ESP32 DevKit, OLED display, environmental & motion sensors, and Li-Ion power.",
    componentSlugs: [
      "esp32-devkit-v1",
      "dht11-temp-humidity",
      "bme280-env-sensor",
      "pir-hc-sr501",
      "soil-moisture-sensor",
      "oled-096-i2c",
      "relay-5v-1ch",
      "tp4056-charger",
      "breadboard-830",
      "jumper-wires",
      "resistor-kit",
      "led-5mm-pack",
      "tactile-pushbutton",
    ],
  },
  {
    slug: "rpi-pico-robotics-kit",
    name: "Raspberry Pi Pico Robotics Kit",
    description:
      "RP2040-based mobile robotics kit with dual H-bridge driver, TT gear motors, ultrasonic, and IR sensors.",
    componentSlugs: [
      "raspberry-pi-pico",
      "l298n-motor-driver",
      "dc-tt-motor",
      "hc-sr04-ultrasonic",
      "ir-line-sensor",
      "sg90-servo",
      "mpu6050-imu",
      "18650-battery-pack",
      "breadboard-830",
      "jumper-wires",
    ],
  },
];
