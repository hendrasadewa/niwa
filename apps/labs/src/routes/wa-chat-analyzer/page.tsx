import { useEffect, useState } from "react";
import { Alert } from "@niwa/ui/components";
import { cn } from "@niwa/ui/utils";
import {
  AnalyzerHeader,
  ChatSidebar,
  ChatWorkspace,
} from "./_components";
import { useWaChatAnalyzer } from "./_hooks";
import WaChatAnalyzerMeta from "./meta";

export default function WaChatAnalyzerPage() {
  const {
    dbStatus,
    dbError,
    chats,
    selectedChat,
    selectedChatId,
    senders,
    chatMessages,
    filters,
    setFilters,
    embeddingStatus,
    embeddingModelProgress,
    webGpu,
    selectedModelId,
    setSelectedModelId,
    llmStatus,
    llmProgress,
    llmProgressText,
    llmError,
    ingestion,
    ingestionNotice,
    searchQuery,
    searchResults,
    hasSearched,
    isSearching,
    searchError,
    runHybridSearch,
    clearSearch,
    promptConfig,
    setPromptConfig,
    messages,
    isQuerying,
    isCleaningUp,
    cleanupNotice,
    selectChat,
    loadSampleChat,
    importChatFile,
    cancelIngestion,
    deleteChat,
    loadLlmModel,
    submitQuery,
    stopQuery,
    clearConversation,
    clearAllChats,
    clearCachedModels,
    clearAllStorage,
  } = useWaChatAnalyzer();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);

  const activeFilterCount = [
    filters.sender,
    filters.dateFrom,
    filters.dateTo,
  ].filter(Boolean).length;

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileDrawerOpen]);

  function handleToggleSidebar() {
    if (typeof window !== "undefined" && window.innerWidth >= 1024) {
      setDesktopSidebarOpen((prev) => !prev);
    } else {
      setMobileDrawerOpen((prev) => !prev);
    }
  }

  const sidebarProps = {
    dbReady: dbStatus === "ready",
    chats,
    selectedChatId,
    senders,
    filters,
    onChangeFilters: setFilters,
    ingestion,
    ingestionNotice,
    onImportFile: (file: File) => void importChatFile(file),
    onLoadSampleChat: () => void loadSampleChat(),
    onCancelIngestion: cancelIngestion,
    onSelectChat: (chatId: string) => {
      selectChat(chatId);
      setMobileDrawerOpen(false);
    },
    onDeleteChat: (chatId: string) => void deleteChat(chatId),
    webGpu,
    embeddingStatus,
    embeddingModelProgress,
    selectedModelId,
    onSelectModelId: setSelectedModelId,
    llmStatus,
    llmProgress,
    llmProgressText,
    llmError,
    onLoadLlm: (modelId?: typeof selectedModelId) => void loadLlmModel(modelId),
    promptConfig,
    onChangePromptConfig: setPromptConfig,
    isCleaningUp,
    cleanupNotice,
    onClearAllChats: clearAllChats,
    onClearCachedModels: clearCachedModels,
    onClearAllStorage: clearAllStorage,
  };

  return (
    <div className="h-dvh overflow-hidden bg-background text-foreground font-sans antialiased flex flex-col">
      <WaChatAnalyzerMeta />
      <AnalyzerHeader />

      {dbError && (
        <div className="shrink-0 px-5 pt-4">
          <Alert variant="error">
            SQLite WASM database error: {dbError}
          </Alert>
        </div>
      )}

      <div className="relative flex-1 min-h-0 flex overflow-hidden">
        {/* Desktop Docked Sidebar */}
        {desktopSidebarOpen && (
          <div className="hidden lg:block w-[320px] shrink-0 border-r border-border min-h-0">
            <ChatSidebar {...sidebarProps} />
          </div>
        )}

        {/* Mobile / Narrow Slide-Over Config Sidebar */}
        <div
          aria-hidden={!mobileDrawerOpen}
          onClick={() => setMobileDrawerOpen(false)}
          className={cn(
            "fixed inset-0 z-30 bg-foreground/25 backdrop-blur-[1px] transition-opacity lg:hidden",
            mobileDrawerOpen
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none"
          )}
        />
        <div
          role="dialog"
          aria-label="Analyzer configuration"
          aria-modal="true"
          className={cn(
            "fixed inset-y-0 left-0 z-40 w-[min(88vw,340px)] border-r border-border bg-surface shadow-[var(--shadow-elevated)] transition-transform duration-200 ease-out lg:hidden",
            mobileDrawerOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <ChatSidebar
            {...sidebarProps}
            onCloseDrawer={() => setMobileDrawerOpen(false)}
          />
        </div>

        {/* Main Chat Workspace */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col">
          <ChatWorkspace
            selectedChat={selectedChat}
            chatMessages={chatMessages}
            filters={filters}
            isSidebarOpen={mobileDrawerOpen || desktopSidebarOpen}
            onToggleSidebar={handleToggleSidebar}
            activeFilterCount={activeFilterCount}
            ingestion={ingestion}
            onCancelIngestion={cancelIngestion}
            webGpu={webGpu}
            llmStatus={llmStatus}
            llmProgress={llmProgress}
            llmProgressText={llmProgressText}
            searchQuery={searchQuery}
            searchResults={searchResults}
            hasSearched={hasSearched}
            isSearching={isSearching}
            searchError={searchError}
            onRunHybridSearch={(q) => void runHybridSearch(q)}
            onClearSearch={clearSearch}
            messages={messages}
            isQuerying={isQuerying}
            onSubmitQuery={(query) => void submitQuery(query)}
            onStopQuery={stopQuery}
            onClearConversation={clearConversation}
            onLoadSampleChat={() => void loadSampleChat()}
            onLoadLlm={() => void loadLlmModel()}
          />
        </div>
      </div>
    </div>
  );
}
