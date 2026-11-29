import { QueryClientProvider } from "@tanstack/react-query";
import { BarcodeScannerProvider } from "react-barcode-scanner";
import { WorkbenchShell } from "@niwa/ui/templates";
import {
  BookDetailCard,
  CameraViewport,
  ScanHistoryList,
  ScannerHeader,
} from "./_components";
import { useBookScanner } from "./_hooks";
import { bookScannerQueryClient } from "./_utils/query-client";
import BookScannerMeta from "./meta";

function BookScannerContent() {
  const {
    activeIsbn,
    manualInput,
    setManualInput,
    validationError,
    history,
    book,
    isLoadingBook,
    isCachedHit,
    bookError,
    selectIsbn,
    handleManualSubmit,
    handleRemoveFromHistory,
    handleClearHistory,
    scanner,
  } = useBookScanner();

  return (
    <WorkbenchShell
      mode="split"
      sidebarPosition="right"
      sidebarWidth="330px"
      header={
        <>
          <BookScannerMeta />
          <ScannerHeader
            cameraStatus={scanner.cameraStatus}
            historyCount={history.length}
            onClearHistory={handleClearHistory}
          />
        </>
      }
      sidebar={
        <ScanHistoryList
          history={history}
          activeIsbn={activeIsbn}
          onSelectBook={(isbn) => {
            setManualInput(isbn);
            selectIsbn(isbn);
          }}
          onRemoveBook={handleRemoveFromHistory}
        />
      }
    >
      <CameraViewport
        cameraStatus={scanner.cameraStatus}
        cameraError={scanner.cameraError}
        facingMode={scanner.facingMode}
        lastRawBarcode={scanner.lastRawBarcode}
        supportedFormats={scanner.supportedFormats}
        activeIsbn={activeIsbn}
        manualInput={manualInput}
        validationError={validationError}
        onChangeManualInput={setManualInput}
        onManualSubmit={handleManualSubmit}
        onSelectPreset={selectIsbn}
        onStartCamera={scanner.startCamera}
        onStopCamera={scanner.stopCamera}
        onToggleFacingMode={scanner.toggleFacingMode}
        onCapture={scanner.handleCapture}
        onCameraError={scanner.handleCameraError}
        onScanError={scanner.handleScanError}
        onScanImageFile={(file) => void scanner.scanImageFile(file)}
      />

      <BookDetailCard
        activeIsbn={activeIsbn}
        book={book}
        isLoading={isLoadingBook}
        isCachedHit={isCachedHit}
        error={bookError}
      />
    </WorkbenchShell>
  );
}

export default function BookScannerPage() {
  return (
    <QueryClientProvider client={bookScannerQueryClient}>
      <BarcodeScannerProvider>
        <BookScannerContent />
      </BarcodeScannerProvider>
    </QueryClientProvider>
  );
}
