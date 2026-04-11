import WS from "jest-websocket-mock";
import WebSocketClient, { notificationsWS, createDiscussionWS, createLiveQuizWS, createWhiteboardWS } from "../websocket";

describe("WebSocketClient", () => {
  let server: WS;
  const ENDPOINT = "/api/v1/test-ws";
  const TEST_TOKEN = "test-token-123";
  let client: WebSocketClient;

  beforeEach(() => {
    // We need to set the NEXT_PUBLIC_API_URL so we know the exact base URL
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:8000";

    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});

    const wsUrl = `ws://localhost:8000${ENDPOINT}?token=${encodeURIComponent(TEST_TOKEN)}`;
    server = new WS(wsUrl);
    client = new WebSocketClient(ENDPOINT);
  });

  afterEach(() => {
    WS.clean();
    jest.restoreAllMocks();
  });

  it("should construct using default url if process.env.NEXT_PUBLIC_API_URL is undefined", () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    const defaultClient = new WebSocketClient("/test");
    expect((defaultClient as any).url).toBe("ws://localhost:8000/test");
  });

  it("should connect to the websocket server", async () => {
    const onConnectSpy = jest.fn();
    client.onConnect(onConnectSpy);

    client.connect(TEST_TOKEN);
    await server.connected;

    expect(client.isConnected()).toBe(true);
    expect(onConnectSpy).toHaveBeenCalled();
  });

  it("should attempt reconnect when websocket initialization fails", () => {
    // Save original WebSocket
    const originalWebSocket = global.WebSocket;

    // Mock WebSocket to throw an error synchronously
    global.WebSocket = jest.fn().mockImplementation(() => {
      throw new Error("Failed to create WebSocket");
    }) as unknown as typeof WebSocket;

    const attemptReconnectSpy = jest.spyOn(client as any, 'attemptReconnect');

    client.connect(TEST_TOKEN);

    expect(console.error).toHaveBeenCalledWith(
      "Failed to create WebSocket connection:",
      expect.any(Error)
    );
    expect(attemptReconnectSpy).toHaveBeenCalled();

    // Restore original WebSocket
    global.WebSocket = originalWebSocket;
  });

  it("should not crash if trying to unregister a handler that doesn't exist", () => {
    const onMessageSpy = jest.fn();
    // Handler never registered
    expect(() => {
      client.off("test-type", onMessageSpy);
    }).not.toThrow();

    // Register then unregister another
    client.on("test-type", jest.fn());
    expect(() => {
      client.off("test-type", onMessageSpy);
    }).not.toThrow();
  });

  it("should handle incoming messages", async () => {
    client.connect(TEST_TOKEN);
    await server.connected;

    const onMessageSpy = jest.fn();
    client.on("test-type", onMessageSpy);

    const message = { type: "test-type", data: "hello" };
    server.send(JSON.stringify(message));

    expect(onMessageSpy).toHaveBeenCalledWith(message);
  });

  it("should handle incoming messages for wildcard type", async () => {
    client.connect(TEST_TOKEN);
    await server.connected;

    const onAllMessagesSpy = jest.fn();
    client.on("*", onAllMessagesSpy);

    const message = { type: "random-type", data: "hello" };
    server.send(JSON.stringify(message));

    expect(onAllMessagesSpy).toHaveBeenCalledWith(message);
  });

  it("should send messages", async () => {
    client.connect(TEST_TOKEN);
    await server.connected;

    const message = { type: "test-type", data: "hello" };
    client.send(message);

    await expect(server).toReceiveMessage(JSON.stringify(message));
  });

  it("should warn if sending message when not connected", () => {
    const message = { type: "test-type", data: "hello" };
    client.send(message);

    expect(console.warn).toHaveBeenCalledWith(
      "⚠️ WebSocket not connected. Message not sent:",
      message
    );
  });

  it("should unregister message handler", async () => {
    client.connect(TEST_TOKEN);
    await server.connected;

    const onMessageSpy = jest.fn();
    client.on("test-type", onMessageSpy);
    client.off("test-type", onMessageSpy);

    const message = { type: "test-type", data: "hello" };
    server.send(JSON.stringify(message));

    expect(onMessageSpy).not.toHaveBeenCalled();
  });

  it("should handle parsing errors silently", async () => {
    client.connect(TEST_TOKEN);
    await server.connected;

    // Send invalid JSON
    server.send("invalid json");

    expect(console.error).toHaveBeenCalledWith(
      "Error parsing WebSocket message:",
      expect.any(Error)
    );
  });

  it("should attempt to reconnect on unexpected close", async () => {
    client.connect(TEST_TOKEN);
    await server.connected;

    const attemptReconnectSpy = jest.spyOn(client as any, 'attemptReconnect');
    const onDisconnectSpy = jest.fn();
    client.onDisconnect(onDisconnectSpy);

    // Close the server to simulate an unexpected disconnection
    server.close();

    // Check that disconnect handler and reconnect were called
    expect(onDisconnectSpy).toHaveBeenCalled();
    expect(attemptReconnectSpy).toHaveBeenCalled();
  });

  it("should not reconnect if reconnect delay triggers but connection is intentionally closed or no token", async () => {
    client.connect(TEST_TOKEN);
    await server.connected;

    const connectSpy = jest.spyOn(client, 'connect');

    // Trigger attemptReconnect
    (client as any).attemptReconnect();

    // Now intentionally close it before timeout fires
    client.disconnect();

    // Wait a bit to ensure the setTimeout in attemptReconnect finishes
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Connect shouldn't be called again
    expect(connectSpy).not.toHaveBeenCalledTimes(2);
  });

  it("should stop reconnecting after max attempts", async () => {
    // Override maxReconnectAttempts for faster testing
    (client as any).maxReconnectAttempts = 2;
    // Set token to allow reconnection
    (client as any).token = TEST_TOKEN;

    const attemptReconnectSpy = jest.spyOn(client as any, 'attemptReconnect');

    // Simulate unexpected close, which calls attemptReconnect
    (client as any).attemptReconnect(); // Attempt 1
    (client as any).attemptReconnect(); // Attempt 2
    (client as any).attemptReconnect(); // Attempt 3 (Should log error and return)

    expect(console.error).toHaveBeenCalledWith("❌ Max reconnection attempts reached");
  });

  it("should not attempt to reconnect on intentional disconnect", async () => {
    client.connect(TEST_TOKEN);
    await server.connected;

    const attemptReconnectSpy = jest.spyOn(client as any, 'attemptReconnect');

    client.disconnect();

    // We expect the connection to close, and attemptReconnect should not be called
    expect(attemptReconnectSpy).not.toHaveBeenCalled();
    expect(client.isConnected()).toBe(false);
  });

  it("should handle disconnect when not connected", () => {
    expect(() => {
      client.disconnect();
    }).not.toThrow();
  });

  it("should handle error event", async () => {
    client.connect(TEST_TOKEN);
    await server.connected;

    // Trigger an error event
    server.error();

    expect(console.error).toHaveBeenCalledWith(
      "❌ WebSocket error:",
      expect.anything()
    );
  });

  it("should handle wss conversion for https urls", () => {
    process.env.NEXT_PUBLIC_API_URL = "https://example.com";
    const secureClient = new WebSocketClient(ENDPOINT);
    expect((secureClient as any).url).toBe(`wss://example.com${ENDPOINT}`);
  });

  describe("Singleton Instances", () => {
    it("should export initialized instances", () => {
      expect(notificationsWS).toBeInstanceOf(WebSocketClient);

      const discussionWS = createDiscussionWS(1);
      expect(discussionWS).toBeInstanceOf(WebSocketClient);

      const liveQuizWS = createLiveQuizWS(1);
      expect(liveQuizWS).toBeInstanceOf(WebSocketClient);

      const whiteboardWS = createWhiteboardWS(1);
      expect(whiteboardWS).toBeInstanceOf(WebSocketClient);
    });
  });
});
