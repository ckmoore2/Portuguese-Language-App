// The Mac app: starts the local server, shows it in a window, and stops it when the window closes.
import AppKit
import WebKit

let appName = "Mercury 3 Nine"
let kioskGreen = NSColor(srgbRed: 0x17 / 255, green: 0x45 / 255, blue: 0x3b / 255, alpha: 1)

/// Talks to the server through run.sh, one command at a time and off the main thread.
final class Server {
    private let queue = DispatchQueue(label: "server")
    private let script = Bundle.main.path(forResource: "run", ofType: "sh")!

    struct Result {
        let output: String
        let problem: String?
    }

    func run(_ command: String, then finish: @escaping (Result) -> Void) {
        queue.async { [script] in
            let process = Process(), output = Pipe(), errors = Pipe()
            process.executableURL = URL(fileURLWithPath: "/bin/bash")
            process.arguments = [script, command]
            process.standardInput = FileHandle.nullDevice
            process.standardOutput = output
            process.standardError = errors
            let result: Result
            do {
                try process.run()
                let text = { (pipe: Pipe) in
                    String(decoding: pipe.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
                }
                let printed = text(output), complaint = text(errors)
                process.waitUntilExit()
                result = Result(output: printed, problem: process.terminationStatus == 0 ? nil : complaint)
            } catch {
                result = Result(output: "", problem: error.localizedDescription)
            }
            DispatchQueue.main.async { finish(result) }
        }
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private let server = Server()
    private var window: NSWindow!
    private var web: WKWebView!
    private let cover = NSView()
    private let message = NSTextField(wrappingLabelWithString: "")
    private let spinner = NSProgressIndicator()
    private let retry = NSButton(title: "Try again", target: nil, action: nil)
    private var home: URL?
    private var isStarting = false
    private var isQuitting = false
    private static let startLimit: TimeInterval = 90
    private static let logHint = "Details are in .data/desktop/server.log in the project folder."

    // MARK: Starting and stopping

    func applicationDidFinishLaunching(_ notification: Notification) {
        makeWindow()
        NSApp.mainMenu = makeMenu()
        start()
        NSApp.activate(ignoringOtherApps: true)
    }

    @objc private func start() {
        guard !isStarting, !isQuitting else { return }
        isStarting = true
        show("Starting \(appName)…", busy: true)
        server.run("start") { [weak self] result in
            guard let self, !self.isQuitting else { return }
            if let problem = result.problem { return self.fail(problem) }
            self.waitUntilReady(deadline: Date().addingTimeInterval(Self.startLimit))
        }
    }

    private func waitUntilReady(deadline: Date) {
        server.run("status") { [weak self] result in
            guard let self, !self.isQuitting else { return }
            if let problem = result.problem { return self.fail(problem) }
            if result.output.hasPrefix("ready "), let url = URL(string: String(result.output.dropFirst(6))) {
                self.home = url
                self.isStarting = false
                self.web.load(URLRequest(url: url))
            } else if result.output == "stopped" {
                self.fail("The app stopped while it was starting. \(Self.logHint)")
            } else if Date() > deadline {
                self.fail("The app is taking too long to start. \(Self.logHint)")
            } else {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.waitUntilReady(deadline: deadline) }
            }
        }
    }

    private func fail(_ text: String) {
        isStarting = false
        let blocked = text.contains("Operation not permitted")
        show(blocked ? "macOS is blocking access to the project folder. Open System Settings, Privacy & Security, Files & Folders, and allow the Desktop folder for \(appName)." : text, busy: false)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        if isQuitting { return .terminateLater }
        isQuitting = true
        server.run("stop") { _ in sender.reply(toApplicationShouldTerminate: true) }
        return .terminateLater
    }

    // MARK: Window

    private func makeWindow() {
        let settings = WKWebViewConfiguration()
        settings.mediaTypesRequiringUserActionForPlayback = [] // Listening rounds play their phrase by themselves
        web = WKWebView(frame: .zero, configuration: settings)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true

        cover.wantsLayer = true
        cover.layer?.backgroundColor = kioskGreen.cgColor
        cover.appearance = NSAppearance(named: .darkAqua) // White text and controls on the green
        message.font = .systemFont(ofSize: 17)
        message.alignment = .center
        message.isSelectable = true
        spinner.style = .spinning
        retry.target = self
        retry.action = #selector(start)
        retry.keyEquivalent = "\r"
        let stack = NSStackView(views: [spinner, message, retry])
        stack.orientation = .vertical
        stack.spacing = 20

        let content = NSView()
        for (view, parent) in [(web as NSView, content), (cover, content), (stack, cover)] {
            view.translatesAutoresizingMaskIntoConstraints = false
            parent.addSubview(view)
        }
        for view in [web as NSView, cover] {
            NSLayoutConstraint.activate([
                view.topAnchor.constraint(equalTo: content.topAnchor), view.bottomAnchor.constraint(equalTo: content.bottomAnchor),
                view.leadingAnchor.constraint(equalTo: content.leadingAnchor), view.trailingAnchor.constraint(equalTo: content.trailingAnchor),
            ])
        }
        NSLayoutConstraint.activate([
            stack.centerXAnchor.constraint(equalTo: cover.centerXAnchor), stack.centerYAnchor.constraint(equalTo: cover.centerYAnchor),
            message.widthAnchor.constraint(lessThanOrEqualToConstant: 460),
            stack.widthAnchor.constraint(lessThanOrEqualTo: cover.widthAnchor, constant: -48),
        ])

        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1200, height: 820),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = appName
        window.contentView = content
        window.contentMinSize = NSSize(width: 375, height: 560)
        window.isReleasedWhenClosed = false
        window.tabbingMode = .disallowed
        window.center()
        window.setFrameAutosaveName("main") // Remembers where the window was
        window.makeKeyAndOrderFront(nil)
    }

    private func show(_ text: String, busy: Bool) {
        cover.isHidden = false
        message.stringValue = text
        retry.isHidden = busy
        spinner.isHidden = !busy
        if busy { spinner.startAnimation(nil) } else { spinner.stopAnimation(nil) }
        NSAccessibility.post(element: NSApp as Any, notification: .announcementRequested,
                             userInfo: [.announcement: text, .priority: NSAccessibilityPriorityLevel.high.rawValue])
    }

    // MARK: Pages

    private func isOurs(_ url: URL) -> Bool {
        guard let home else { return false }
        return url.scheme == home.scheme && url.host == home.host && url.port == home.port
    }

    /// Dictionaries, sources and legal pages open in the normal browser.
    private func openOutside(_ url: URL) {
        if ["https", "http", "mailto"].contains(url.scheme?.lowercased() ?? "") { NSWorkspace.shared.open(url) }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url, action.targetFrame?.isMainFrame != false else { return decisionHandler(.allow) }
        if action.shouldPerformDownload && isOurs(url) { return decisionHandler(.download) }
        if isOurs(url) || url.absoluteString == "about:blank" { return decisionHandler(.allow) }
        decisionHandler(.cancel)
        if action.navigationType == .linkActivated { openOutside(url) }
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        let disposition = (response.response as? HTTPURLResponse)?.value(forHTTPHeaderField: "Content-Disposition") ?? ""
        decisionHandler(disposition.lowercased().hasPrefix("attachment") || !response.canShowMIMEType ? .download : .allow)
    }

    /// Links that ask for a new tab. Ours stay in this window.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url {
            if isOurs(url) { webView.load(action.request) } else { openOutside(url) }
        }
        return nil
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { cover.isHidden = true }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        let code = (error as NSError).code
        // Cancelled by a newer click, or turned into a download
        if code == NSURLErrorCancelled || code == 102 { return }
        fail("The app isn't answering. It may have stopped.")
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    // MARK: Microphone and messages

    /// macOS still asks the learner once. This only stops the web view asking a second time, on our own pages.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        let ours = origin.host == home?.host && origin.port == home?.port ?? -1
        decisionHandler(ours && type == .microphone ? .grant : .deny)
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage text: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = NSAlert()
        alert.messageText = text
        alert.beginSheetModal(for: window) { _ in completionHandler() }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage text: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = NSAlert()
        alert.messageText = text
        alert.addButton(withTitle: "OK")
        alert.addButton(withTitle: "Cancel")
        alert.beginSheetModal(for: window) { completionHandler($0 == .alertFirstButtonReturn) }
    }

    // MARK: Downloads ("Download my data")

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let panel = NSSavePanel()
        panel.nameFieldStringValue = suggestedFilename
        panel.preventsApplicationTerminationWhenModal = false // Quit still works while it's open
        panel.beginSheetModal(for: window) { answer in
            guard answer == .OK, let url = panel.url else { return completionHandler(nil) }
            // The panel has already asked about replacing, and WebKit won't write over a file.
            try? FileManager.default.removeItem(at: url)
            completionHandler(url)
        }
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        if (error as NSError).code == NSURLErrorCancelled { return }
        let alert = NSAlert()
        alert.messageText = "The file couldn't be saved."
        alert.informativeText = error.localizedDescription
        alert.beginSheetModal(for: window)
    }

    // MARK: Menu

    @objc private func goHome() { if let home { web.load(URLRequest(url: home)) } }
    @objc private func zoomIn() { web.pageZoom = min(web.pageZoom + 0.1, 3) }
    @objc private func zoomOut() { web.pageZoom = max(web.pageZoom - 0.1, 0.5) }
    @objc private func actualSize() { web.pageZoom = 1 }

    private func makeMenu() -> NSMenu {
        func item(_ title: String, _ action: Selector?, _ key: String = "", to target: AnyObject? = nil, with extra: NSEvent.ModifierFlags = []) -> NSMenuItem {
            let item = NSMenuItem(title: title, action: action, keyEquivalent: key)
            item.target = target
            item.keyEquivalentModifierMask = extra.union(.command)
            return item
        }
        func menu(_ title: String, _ items: [NSMenuItem]) -> NSMenuItem {
            let holder = NSMenuItem(), menu = NSMenu(title: title)
            items.forEach(menu.addItem)
            holder.submenu = menu
            return holder
        }
        let windowMenu = menu("Window", [
            item("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m"),
            item("Enter Full Screen", #selector(NSWindow.toggleFullScreen(_:)), "f", with: .control),
        ])
        NSApp.windowsMenu = windowMenu.submenu
        let bar = NSMenu()
        [
            menu(appName, [
                item("About \(appName)", #selector(NSApplication.orderFrontStandardAboutPanel(_:))), .separator(),
                item("Hide \(appName)", #selector(NSApplication.hide(_:)), "h"),
                item("Hide Others", #selector(NSApplication.hideOtherApplications(_:)), "h", with: .option), .separator(),
                item("Quit \(appName)", #selector(NSApplication.terminate(_:)), "q"),
            ]),
            menu("File", [item("Close and Stop", #selector(NSWindow.performClose(_:)), "w")]),
            // Without this menu, copy and paste shortcuts don't reach the page.
            menu("Edit", [
                item("Undo", Selector(("undo:")), "z"), item("Redo", Selector(("redo:")), "z", with: .shift), .separator(),
                item("Cut", #selector(NSText.cut(_:)), "x"), item("Copy", #selector(NSText.copy(_:)), "c"),
                item("Paste", #selector(NSText.paste(_:)), "v"), item("Select All", #selector(NSText.selectAll(_:)), "a"),
            ]),
            menu("View", [
                item("Today", #selector(goHome), "t", to: self),
                item("Back", #selector(WKWebView.goBack(_:)), "[", to: web), item("Forward", #selector(WKWebView.goForward(_:)), "]", to: web),
                item("Reload", #selector(WKWebView.reload(_:)), "r", to: web), .separator(),
                item("Zoom In", #selector(zoomIn), "+", to: self), item("Zoom Out", #selector(zoomOut), "-", to: self),
                item("Actual Size", #selector(actualSize), "0", to: self),
            ]),
            windowMenu,
        ].forEach(bar.addItem)
        return bar
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.setActivationPolicy(.regular)
app.delegate = delegate
app.run()
