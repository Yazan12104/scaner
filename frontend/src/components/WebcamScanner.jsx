import { useEffect, useRef } from "react";
import Quagga from "quagga";

const WebcamScanner = ({ onDetected }) => {
  const detected = useRef({});

  useEffect(() => {
    Quagga.init(
      {
        inputStream: {
          type: "LiveStream",
          target: document.querySelector("#webcam"),
          constraints: {
            facingMode: "environment",
          },
        },
        locate: true,
        decoder: {
          readers: ["ean_reader", "ean_8_reader", "code_128_reader"],
        },
      },
      (err) => {
        if (err) return;
        Quagga.start();
      }
    );

    Quagga.onDetected((res) => {
      const code = res.codeResult.code;
      if (!/^\d{8,13}$/.test(code)) return;

      detected.current[code] = (detected.current[code] || 0) + 1;

      if (detected.current[code] >= 3) {
        Quagga.stop();
        onDetected(code);
      }
    });

    return () => {
      Quagga.stop();
      Quagga.offDetected();
    };
  }, [onDetected]);

  return <div id="webcam" style={{ width: 300, height: 220 }} />;
};

export default WebcamScanner;
