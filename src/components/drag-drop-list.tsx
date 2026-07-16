"use client";

import { useState, useRef } from "react";

interface DragDropListProps<T> {
  items: T[];
  keyExtractor: (item: T) => string;
  renderItem: (item: T, index: number, isDragging: boolean) => React.ReactNode;
  onReorder: (newOrder: T[]) => void;
  disabled?: boolean;
}

export function DragDropList<T>({
  items,
  keyExtractor,
  renderItem,
  onReorder,
  disabled = false,
}: DragDropListProps<T>) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const dragNode = useRef<HTMLDivElement | null>(null);

  function handleDragStart(e: React.DragEvent, index: number) {
    if (disabled) return;

    setDraggedIndex(index);
    dragNode.current = e.target as HTMLDivElement;

    // Make the drag image slightly transparent
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", String(index));
    }

    // Delay adding dragging class for visual feedback
    setTimeout(() => {
      if (dragNode.current) {
        dragNode.current.classList.add("opacity-50");
      }
    }, 0);
  }

  function handleDragEnd() {
    if (dragNode.current) {
      dragNode.current.classList.remove("opacity-50");
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
    dragNode.current = null;
  }

  function handleDragOver(e: React.DragEvent, index: number) {
    e.preventDefault();
    if (disabled || draggedIndex === null || draggedIndex === index) return;

    setDragOverIndex(index);
  }

  function handleDragLeave() {
    setDragOverIndex(null);
  }

  function handleDrop(e: React.DragEvent, dropIndex: number) {
    e.preventDefault();
    if (disabled || draggedIndex === null || draggedIndex === dropIndex) return;

    const newItems = [...items];
    const [draggedItem] = newItems.splice(draggedIndex, 1);
    newItems.splice(dropIndex, 0, draggedItem);

    onReorder(newItems);
    setDraggedIndex(null);
    setDragOverIndex(null);
  }

  return (
    <div className="space-y-2">
      {items.map((item, index) => {
        const key = keyExtractor(item);
        const isDragging = draggedIndex === index;
        const isDragOver = dragOverIndex === index;

        return (
          <div
            key={key}
            draggable={!disabled}
            onDragStart={(e) => handleDragStart(e, index)}
            onDragEnd={handleDragEnd}
            onDragOver={(e) => handleDragOver(e, index)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, index)}
            className={`
              transition-all duration-150
              ${!disabled ? "cursor-grab active:cursor-grabbing" : ""}
              ${isDragOver ? "translate-y-1 opacity-70" : ""}
            `}
          >
            {/* Drop indicator line */}
            {isDragOver && draggedIndex !== null && draggedIndex > index && (
              <div className="mb-2 h-0.5 rounded-full bg-primary-accent" />
            )}

            {renderItem(item, index, isDragging)}

            {/* Drop indicator line */}
            {isDragOver && draggedIndex !== null && draggedIndex < index && (
              <div className="mt-2 h-0.5 rounded-full bg-primary-accent" />
            )}
          </div>
        );
      })}
    </div>
  );
}
