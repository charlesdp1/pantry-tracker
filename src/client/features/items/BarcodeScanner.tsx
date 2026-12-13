import { IonContent, IonIcon, IonModal } from '@ionic/react';
import { close } from 'ionicons/icons';
import { useEffect, useEffectEvent, useRef } from 'react';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';
import './BarcodeScanner.css';

type Props = {
  isOpen: boolean;
  onScan: (barcode: string) => void;
  onError: () => void;
  onClose: () => void;
};

export function BarcodeScanner({ isOpen, onScan, onError, onClose }: Props) {
  return (
    <IonModal isOpen={isOpen} className="barcode-scanner" onDidDismiss={onClose}>
      <IonContent>
        {/* Mounted only while open, so the camera turns off as soon as the scanner closes. */}
        {isOpen && <CameraView onScan={onScan} onError={onError} />}
        <div className="barcode-scanner-target" />
        <p className="barcode-scanner-hint">Centrez le code-barres</p>
        <button
          type="button"
          className="barcode-scanner-close"
          aria-label="Fermer"
          onClick={onClose}
        >
          <IonIcon icon={close} />
        </button>
      </IonContent>
    </IonModal>
  );
}

const pauseMs = 100;

// Served by the app rather than the library's default CDN. One shared object: the library compares
// overrides shallowly and recompiles the decoder whenever they change.
const zxingOverrides = {
  locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path),
};

function CameraView({ onScan, onError }: Pick<Props, 'onScan' | 'onError'>) {
  const video = useRef<HTMLVideoElement>(null);
  const scanned = useEffectEvent(onScan);
  const failed = useEffectEvent(onError);

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | undefined;
    const stopCamera = () => {
      for (const track of stream?.getTracks() ?? []) {
        track.stop();
      }
    };

    async function scan() {
      // iOS Safari has no BarcodeDetector, so a WASM decoder reads the frames; it loads only here.
      const { prepareZXingModule, readBarcodes } = await import('zxing-wasm/reader');
      prepareZXingModule({ overrides: zxingOverrides });
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 } },
        audio: false,
      });
      const element = video.current;
      // Closed while the camera was starting: the cleanup below ran before there was a stream.
      if (stopped || !element) {
        stopCamera();
        return;
      }
      element.srcObject = stream;
      await element.play();
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) {
        throw new Error('Canvas 2D context unavailable');
      }
      while (!stopped) {
        if (element.videoWidth > 0) {
          canvas.width = element.videoWidth;
          canvas.height = element.videoHeight;
          context.drawImage(element, 0, 0);
          const [result] = await readBarcodes(
            context.getImageData(0, 0, canvas.width, canvas.height),
            { formats: ['EANUPC'], maxNumberOfSymbols: 1 },
          );
          if (result && !stopped) {
            scanned(result.text);
            return;
          }
        }
        await new Promise((resolve) => {
          setTimeout(resolve, pauseMs);
        });
      }
    }

    scan().catch(() => {
      if (!stopped) {
        failed();
      }
    });

    return () => {
      stopped = true;
      stopCamera();
    };
  }, []);

  return <video ref={video} className="barcode-scanner-video" muted playsInline />;
}
