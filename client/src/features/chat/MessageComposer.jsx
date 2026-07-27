import { useEffect, useRef, useState } from "react";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

const ALLOWED_FILE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",

  "application/pdf",

  "text/plain",

  "application/msword",

  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",

  "application/vnd.ms-excel",

  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",

  "application/zip",

  "application/x-zip-compressed",
]);

function formatFileSize(value) {
  const bytes = Number(value) || 0;

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const kilobytes = bytes / 1024;

  if (kilobytes < 1024) {
    return `${kilobytes.toFixed(1)} KB`;
  }

  return `${(kilobytes / 1024).toFixed(1)} MB`;
}

function MessageComposer({
  disabled,

  onSend,

  onSendAttachment,

  onTypingActivity,

  onTypingStop,

  isUploadingAttachment,

  uploadProgress,
}) {
  const fileInputRef = useRef(null);

  const [content, setContent] = useState("");

  const [selectedFile, setSelectedFile] = useState(null);

  const [fileError, setFileError] = useState("");

  useEffect(() => {
    if (disabled) {
      onTypingStop();
    }
  }, [disabled, onTypingStop]);

  function clearSelectedFile() {
    setSelectedFile(null);

    setFileError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];

    setFileError("");

    if (!file) {
      setSelectedFile(null);

      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setFileError("File cannot exceed 10 MB");

      event.target.value = "";

      return;
    }

    if (!ALLOWED_FILE_TYPES.has(file.type)) {
      setFileError(`Unsupported file type: ${file.type || "unknown"}`);

      event.target.value = "";

      return;
    }

    setSelectedFile(file);
  }

  async function submitMessage() {
    const normalizedContent = content.trim();

    if (disabled || isUploadingAttachment) {
      return;
    }

    if (selectedFile) {
      onTypingStop();

      try {
        await onSendAttachment({
          file: selectedFile,

          caption: normalizedContent,
        });

        clearSelectedFile();

        setContent("");
      } catch {
        // Keep the selected file so
        // the user can retry.
      }

      return;
    }

    if (!normalizedContent) {
      return;
    }

    onTypingStop();

    onSend(normalizedContent);

    setContent("");
  }

  function handleSubmit(event) {
    event.preventDefault();

    void submitMessage();
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();

      void submitMessage();
    }
  }

  function handleChange(event) {
    const nextContent = event.target.value;

    setContent(nextContent);

    onTypingActivity(nextContent);
  }

  const canSend = selectedFile || content.trim();

  return (
    <form className="message-composer" onSubmit={handleSubmit}>
      <input
        ref={fileInputRef}
        className="attachment-input"
        type="file"
        accept={[
          ".jpg",
          ".jpeg",
          ".png",
          ".webp",
          ".gif",
          ".pdf",
          ".txt",
          ".doc",
          ".docx",
          ".xls",
          ".xlsx",
          ".zip",
        ].join(",")}
        disabled={disabled || isUploadingAttachment}
        onChange={handleFileChange}
      />

      {selectedFile && (
        <div className="selected-attachment">
          <span className="selected-attachment__icon">
            {selectedFile.type.startsWith("image/") ? "IMG" : "FILE"}
          </span>

          <span className="selected-attachment__details">
            <strong>{selectedFile.name}</strong>

            <small>{formatFileSize(selectedFile.size)}</small>
          </span>

          {!isUploadingAttachment && (
            <button
              type="button"
              aria-label="Remove attachment"
              onClick={clearSelectedFile}
            >
              ×
            </button>
          )}

          {isUploadingAttachment && (
            <span className="upload-percentage">{uploadProgress}%</span>
          )}
        </div>
      )}

      {fileError && <p className="composer-error">{fileError}</p>}

      <div className="message-composer__controls">
        <button
          type="button"
          className="attachment-button"
          disabled={disabled || isUploadingAttachment}
          onClick={() => {
            fileInputRef.current?.click();
          }}
        >
          Attach
        </button>

        <textarea
          value={content}
          rows={1}
          maxLength={2000}
          disabled={disabled || isUploadingAttachment}
          placeholder={
            selectedFile
              ? "Add an optional caption"
              : disabled
                ? "Real-time connection unavailable"
                : "Write a message"
          }
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={onTypingStop}
        />

        <button
          type="submit"
          className="send-button"
          disabled={disabled || isUploadingAttachment || !canSend}
        >
          {isUploadingAttachment
            ? "Uploading…"
            : selectedFile
              ? "Upload"
              : "Send"}
        </button>
      </div>

      {isUploadingAttachment && (
        <div
          className="upload-progress"
          aria-label={`Upload ${uploadProgress}% complete`}
        >
          <span
            style={{
              width: `${uploadProgress}%`,
            }}
          />
        </div>
      )}
    </form>
  );
}

export default MessageComposer;
