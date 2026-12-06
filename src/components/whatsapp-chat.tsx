"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Send, X } from "lucide-react";
import { whatsappLink, type ContactChannels } from "@/lib/contact-channels";

/** Delay before a hover-opened pop-up closes, so the pointer can cross the gap. */
const CLOSE_DELAY = 300;

/**
 * Floating WhatsApp button with a chat pop-up.
 *
 * - Mouse: hovering the button (or the pop-up) opens it; it closes shortly
 *   after the pointer leaves, unless the visitor is typing in it.
 * - Touch and keyboard: the button toggles it. Escape or a click outside
 *   closes it and returns focus to the button.
 * - "Send" (or Enter) opens WhatsApp with the typed message for the
 *   configured number; Shift+Enter adds a new line.
 */
export function WhatsAppChat({
  channels,
  brand,
  icon,
}: {
  channels: ContactChannels;
  brand: string;
  icon: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState(channels.whatsappMessage);
  const closeTimer = useRef<number | null>(null);
  /** "hover": opened by the mouse, closes when it leaves. "pinned": stays. */
  const mode = useRef<"hover" | "pinned">("hover");
  /** Pointer type of the last press on the button ("" for keyboard). */
  const lastPointer = useRef("");
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const titleId = useId();
  const panelId = useId();
  const title = channels.whatsappTitle || `Welcome to ${brand}`;

  const cancelClose = useCallback(() => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }, []);
  const show = useCallback(
    (how: "hover" | "pinned") => {
      cancelClose();
      // A hover never downgrades a pop-up the visitor pinned by clicking.
      if (how === "pinned" || !open) mode.current = how;
      setOpen(true);
    },
    [cancelClose, open],
  );
  const close = useCallback(
    (returnFocus = false) => {
      cancelClose();
      setOpen(false);
      if (returnFocus) button.current?.focus();
    },
    [cancelClose],
  );
  const closeSoon = useCallback(() => {
    cancelClose();
    if (mode.current === "pinned") return;
    closeTimer.current = window.setTimeout(() => {
      // Keep it open while the visitor is typing in it.
      if (root.current?.contains(document.activeElement)) return;
      setOpen(false);
    }, CLOSE_DELAY);
  }, [cancelClose]);

  useEffect(() => cancelClose, [cancelClose]);

  // Escape and outside clicks close an open pop-up.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(true);
    };
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, close]);

  const send = () => {
    const href = whatsappLink(channels, message);
    if (!href) return;
    window.open(href, "_blank", "noopener,noreferrer");
    close();
  };

  // Hover only for a real mouse: touch also fires pointerenter, which would
  // open the pop-up and let the tap's click close it again at once.
  const hoverProps = {
    onPointerEnter: (event: React.PointerEvent) => {
      if (event.pointerType === "mouse") show("hover");
    },
    onPointerLeave: (event: React.PointerEvent) => {
      if (event.pointerType === "mouse") closeSoon();
    },
  };

  return (
    <div className="wa-chat" ref={root}>
      {open && (
        <div
          id={panelId}
          className="wa-chat-panel"
          role="dialog"
          aria-labelledby={titleId}
          {...hoverProps}
        >
          <div className="wa-chat-head">
            <span className="wa-chat-badge" aria-hidden="true">
              {icon}
            </span>
            <strong id={titleId}>{title}</strong>
            <button
              type="button"
              className="wa-chat-close"
              aria-label={channels.whatsappClose}
              onClick={() => close(true)}
            >
              <X size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="wa-chat-body">
            <p className="wa-chat-bubble">{channels.whatsappGreeting}</p>
            <textarea
              ref={field}
              rows={3}
              maxLength={1000}
              value={message}
              placeholder={channels.whatsappPlaceholder}
              aria-label={channels.whatsappPlaceholder}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  send();
                }
              }}
            />
            <button type="button" className="wa-chat-send" onClick={send}>
              {channels.whatsappSend}
              <Send size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      <button
        ref={button}
        type="button"
        className="sticky-whatsapp"
        aria-label={channels.whatsappLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        title={open ? undefined : channels.whatsappLabel}
        onPointerDown={(event) => {
          lastPointer.current = event.pointerType;
        }}
        onClick={() => {
          const touch = lastPointer.current === "touch";
          lastPointer.current = "";
          // Opened by hovering: the click pins it open and moves to the
          // message box rather than closing it again.
          if (open && mode.current === "hover") {
            show("pinned");
            field.current?.focus();
            return;
          }
          if (open) {
            close();
            return;
          }
          show("pinned");
          // Mouse and keyboard users land in the message box; touch users are
          // not forced into the on-screen keyboard.
          if (!touch) requestAnimationFrame(() => field.current?.focus());
        }}
        {...hoverProps}
      >
        {icon}
      </button>
    </div>
  );
}
