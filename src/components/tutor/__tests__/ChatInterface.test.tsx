import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ChatInterface } from "../ChatInterface";

// Mock resize observer which might be needed by some components or textareas
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Mock ScrollIntoView
window.HTMLElement.prototype.scrollIntoView = jest.fn();

// Mock dependencies that can cause issues in JSDOM
jest.mock("react-markdown", () => ({ children }: any) => <div data-testid="markdown">{children}</div>);
jest.mock("react-syntax-highlighter", () => ({
  Prism: (props: any) => <div data-testid="syntax-highlighter">{props.children}</div>
}));
jest.mock("remark-gfm", () => () => {});
jest.mock("react-syntax-highlighter/dist/esm/styles/prism", () => ({ atomDark: {} }));

describe("ChatInterface", () => {
  const mockOnSendMessage = jest.fn();

  beforeEach(() => {
    mockOnSendMessage.mockClear();
    (window.HTMLElement.prototype.scrollIntoView as jest.Mock).mockClear();
  });

  it("should not call onSendMessage when input is empty and Send button is clicked", () => {
    render(
      <ChatInterface
        messages={[]}
        onSendMessage={mockOnSendMessage}
        isLoading={false}
      />
    );

    const sendButton = screen.getByRole("button"); // The Send button is an icon button
    fireEvent.click(sendButton);

    expect(mockOnSendMessage).not.toHaveBeenCalled();
  });

  it("should not call onSendMessage when input contains only whitespace and Send button is clicked", () => {
    render(
      <ChatInterface
        messages={[]}
        onSendMessage={mockOnSendMessage}
        isLoading={false}
      />
    );

    const input = screen.getByPlaceholderText("Ask your AI tutor anything...");
    fireEvent.change(input, { target: { value: "   " } });

    const sendButton = screen.getByRole("button");
    fireEvent.click(sendButton);

    expect(mockOnSendMessage).not.toHaveBeenCalled();
  });

  it("should not call onSendMessage when input is empty and Enter key is pressed", () => {
    render(
      <ChatInterface
        messages={[]}
        onSendMessage={mockOnSendMessage}
        isLoading={false}
      />
    );

    const input = screen.getByPlaceholderText("Ask your AI tutor anything...");
    fireEvent.keyDown(input, { key: "Enter", code: "Enter", charCode: 13 });

    expect(mockOnSendMessage).not.toHaveBeenCalled();
  });

  it("should not call onSendMessage when isLoading is true, even with valid input", () => {
    render(
      <ChatInterface
        messages={[]}
        onSendMessage={mockOnSendMessage}
        isLoading={true}
      />
    );

    const input = screen.getByPlaceholderText("Ask your AI tutor anything...");
    fireEvent.change(input, { target: { value: "Hello" } });

    const sendButton = screen.getByRole("button");
    fireEvent.click(sendButton);

    expect(mockOnSendMessage).not.toHaveBeenCalled();
  });

  it("should call onSendMessage with correct input when Send button is clicked with valid input", () => {
    render(
      <ChatInterface
        messages={[]}
        onSendMessage={mockOnSendMessage}
        isLoading={false}
      />
    );

    const input = screen.getByPlaceholderText("Ask your AI tutor anything...");
    fireEvent.change(input, { target: { value: "Hello there" } });

    const sendButton = screen.getByRole("button");
    fireEvent.click(sendButton);

    expect(mockOnSendMessage).toHaveBeenCalledTimes(1);
    expect(mockOnSendMessage).toHaveBeenCalledWith("Hello there");
  });
});
