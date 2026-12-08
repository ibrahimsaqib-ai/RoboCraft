// Display labels for the Phase 9 power and firmware fields. No server-only
// imports: the submission form uses these too.

export const LOGIC_LEVEL_LABELS: Record<string, string> = {
  LOGIC_3V3: "3.3 V logic",
  LOGIC_5V: "5 V logic",
};

export const CODE_LANGUAGE_LABELS: Record<string, string> = {
  ARDUINO_CPP: "Arduino C++",
  MICROPYTHON: "MicroPython",
};

/** Where each language's libraries are installed from. */
export const LIBRARY_SOURCE_HINTS: Record<string, string> = {
  ARDUINO_CPP: "Install from the Arduino IDE Library Manager",
  MICROPYTHON: "Install with mip or copy onto the board",
};
