import {Download, Share, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-zinc-700 transition-colors hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
      >
        <Download className="h-3 w-3" aria-hidden="true" />
        <span>Add to Home Screen</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-zinc-700 transition-colors hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
        >
          <Share className="h-3 w-3" aria-hidden="true" />
          <span>Add to Home Screen</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Add TrailerPark to Home Screen"
            className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-[2px]"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/apple-touch-icon.png"
                    alt="TrailerPark icon"
                    className="h-11 w-11 rounded-xl border border-zinc-200 bg-white object-contain p-1"
                  />
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-950">
                      Add TrailerPark
                    </h3>
                    <p className="font-mono text-[11px] text-zinc-500">
                      iOS Home Screen
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close instructions"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-2 font-mono text-xs leading-relaxed text-zinc-600">
                <li>
                  1. Tap the <strong className="text-zinc-950">Share</strong> button
                  in Safari.
                </li>
                <li>
                  2. Scroll down and tap{' '}
                  <strong className="text-zinc-950">Add to Home Screen</strong>.
                </li>
                <li>
                  3. Tap <strong className="text-zinc-950">Add</strong> to save the
                  icon.
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full cursor-pointer rounded-lg bg-zinc-950 py-2 font-mono text-xs text-white transition-colors hover:bg-zinc-800"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
