import { useState } from "react";
import KeyboardScanner from "./KeyboardScanner";
import WebcamScanner from "./WebcamScanner";

const BarcodeScanner = ({ onDetected }) => {
  const [useWebcam, setUseWebcam] = useState(false);

  return (
    <div>
      {/* USB / Keyboard (دائمًا شغال) */}
      <KeyboardScanner enabled={!useWebcam} onDetected={onDetected} />

      {/* Webcam (اختياري) */}
      {useWebcam && <WebcamScanner onDetected={onDetected} />}

      <button onClick={() => setUseWebcam(!useWebcam)}>
        {useWebcam ? "إيقاف الكاميرا" : "تشغيل الكاميرا"}
      </button>
    </div>
  );
};

export default BarcodeScanner;