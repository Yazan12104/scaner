import { useEffect, useRef } from "react";

const KeyboardScanner = ({ onDetected, enabled }) => {
  const inputRef = useRef();

  useEffect(() => {
    if (enabled) inputRef.current.focus();
  }, [enabled]);

  const handleKeyDown = (e) => {
    if (!enabled) return;

    if (e.key === "Enter") {
      const code = inputRef.current.value.trim();
      if (code) onDetected(code);
      inputRef.current.value = "";
    }
  };

  return (
    <input
      ref={inputRef}
      onKeyDown={handleKeyDown}
      style={{ position: "absolute", opacity: 0 }}
    />
  );
};

export default KeyboardScanner;
