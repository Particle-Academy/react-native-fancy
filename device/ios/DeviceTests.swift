import XCTest

/// Works the installed example app on a simulator with Apple's own XCUITest.
/// `SHOTS` is a folder on the Mac: a process in the simulator can write there.
final class DeviceTests: XCTestCase {
  let app = XCUIApplication(bundleIdentifier: "com.particleacademy.reactnativefancyexample")

  override func setUp() {
    continueAfterFailure = false
  }

  override func tearDown() {
    if let run = testRun, run.totalFailureCount > 0 { shot("failed-\(name.filter { $0.isLetter || $0.isNumber })") }
  }

  // MARK: helpers

  /// Asks the workflow to switch the simulator with `simctl`: `XCUIDevice.appearance` changed
  /// nothing on the runners.
  func phone(_ mode: String) {
    let folder = URL(fileURLWithPath: ProcessInfo.processInfo.environment["SHOTS"]!)
    XCTAssertNoThrow(try mode.write(to: folder.appendingPathComponent("want-mode"), atomically: true, encoding: .utf8))
    until("the simulator in \(mode)") {
      (try? String(contentsOf: folder.appendingPathComponent("has-mode"), encoding: .utf8)) == mode
    }
  }

  func shot(_ name: String) {
    guard let folder = ProcessInfo.processInfo.environment["SHOTS"] else { return }
    let file = URL(fileURLWithPath: folder).appendingPathComponent("\(name).png")
    XCTAssertNoThrow(try XCUIScreen.main.screenshot().pngRepresentation.write(to: file))
  }

  func part(_ id: String) -> XCUIElement { app.descendants(matching: .any).matching(identifier: id).firstMatch }

  @discardableResult
  func see(_ id: String, _ line: UInt = #line) -> XCUIElement {
    let element = part(id)
    XCTAssertTrue(element.waitForExistence(timeout: 15), "No \(id) on the screen", line: line)
    return element
  }

  func until(_ what: String, _ line: UInt = #line, _ test: @escaping () -> Bool) {
    let end = Date().addingTimeInterval(15)
    while !test() {
      if Date() > end { return XCTFail("Did not happen: \(what)", line: line) }
      Thread.sleep(forTimeInterval: 0.25)
    }
  }

  func says(_ id: String, _ text: String, _ line: UInt = #line) {
    until("\(id) says \(text)", line) { self.part(id).exists && self.part(id).label.contains(text) }
  }

  func start(_ screen: String? = nil, _ arguments: [String] = []) {
    app.terminate()
    app.launchArguments = arguments
    app.launch()
    see("press")
    if let screen {
      see("screen-\(screen)").tap()
      until("screen \(screen)") { !self.part("press").exists }
    }
  }

  func openSheet() {
    see("open-sheet").tap()
    see("sheet-close")
    Thread.sleep(forTimeInterval: 0.6)
  }

  func pageAnswers(_ line: UInt = #line) {
    until("the sheet gone", line) { !self.part("sheet-close").exists }
    let before = Int(see("presses").label.filter(\.isNumber))!
    until("the page can be pressed", line) { self.part("press").isHittable }
    see("press").tap()
    says("presses", "Pressed \(before + 1) times", line)
  }

  func drag(from element: XCUIElement, by points: CGFloat) {
    let start = element.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.5))
    start.press(forDuration: 0.05, thenDragTo: start.withOffset(CGVector(dx: 0, dy: points)))
  }

  func closeInEveryWay() {
    openSheet()
    see("sheet-close").tap()
    pageAnswers()

    openSheet()
    see("sheet-done").tap()
    pageAnswers()

    openSheet()
    app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.12)).tap()
    pageAnswers()

    openSheet()
    drag(from: see("sheet-title"), by: 240)
    pageAnswers()
  }

  func bigEnough(_ ids: [String]) {
    for id in ids {
      let frame = see(id).frame
      XCTAssertGreaterThanOrEqual(frame.width, 43.5, "\(id) is \(frame.width) pt wide")
      XCTAssertGreaterThanOrEqual(frame.height, 43.5, "\(id) is \(frame.height) pt high")
    }
  }

  // MARK: checks

  func test01Starts() {
    start()
    shot("try-light")
    XCTAssertEqual(app.state, .runningForeground)
  }

  func test00Probe() {
    start()
    for round in 1...3 {
      for id in ["probe-free", "name"] {
        see(id).tap()
        _ = app.keyboards.firstMatch.waitForExistence(timeout: 15)
        Thread.sleep(forTimeInterval: 1)
        see(id).typeText("Ada Lovelace")
        Thread.sleep(forTimeInterval: 2)
        print("PROBE \(round) \(id) at once: \(part(id).value as? String ?? "nil")")
        for c in "xyz" { see(id).typeText(String(c)); Thread.sleep(forTimeInterval: 0.3) }
        Thread.sleep(forTimeInterval: 1)
        print("PROBE \(round) \(id) one by one: \(part(id).value as? String ?? "nil")")
      }
    }
  }

  func test02Button() {
    start()
    see("press").tap()
    says("presses", "Pressed 1 times")
    see("off").tap()
    see("press").tap()
    says("presses", "Pressed 2 times")
  }

  func test03NamesRolesStates() {
    start()
    XCTAssertEqual(see("press").elementType, .button)
    XCTAssertEqual(see("press").label, "Press me")
    XCTAssertTrue(see("press").isEnabled)
    XCTAssertFalse(see("off").isEnabled)
    XCTAssertTrue(see("screen-try").isSelected)
    XCTAssertFalse(see("screen-rows").isSelected)
    XCTAssertEqual(see("name").elementType, .textField)
    XCTAssertEqual(see("name").label, "Name, required")
    XCTAssertEqual(see("note").elementType, .textView)
    openSheet()
    XCTAssertEqual(see("sheet-close").elementType, .button)
    XCTAssertEqual(see("sheet-close").label, "Close")
  }

  func test04Typing() {
    start()
    see("name").tap()
    XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 15), "No keyboard")
    Thread.sleep(forTimeInterval: 0.8)
    see("name").typeText("Ada")
    until("Ada in the Input") { self.part("name").value as? String == "Ada" }
    see("name").typeText("7")
    see("name-error")
    XCTAssertTrue(see("name").label.contains("invalid"))
    shot("input-error")
    see("name").typeText(XCUIKeyboardKey.delete.rawValue)
    until("no error") { !self.part("name-error").exists }
    let empty = see("note").frame.height
    see("note").tap()
    see("note").typeText("one\ntwo\nthree\nfour\nfive")
    until("five lines") { self.part("note").value as? String == "one\ntwo\nthree\nfour\nfive" }
    XCTAssertGreaterThan(see("note").frame.height, empty)
    shot("textarea")
  }

  func test05List() {
    start("rows")
    XCTAssertTrue(see("rows-item-1").isSelected)
    see("rows-item-2").tap()
    until("row 2 selected") { self.part("rows-item-2").isSelected && !self.part("rows-item-1").isSelected }
    XCTAssertFalse(see("rows-item-3").isEnabled)
    see("rows-item-3").tap()
    XCTAssertFalse(see("rows-item-3").isSelected)
    bigEnough(["rows-item-1", "rows-item-2", "screen-rows"])
    shot("list")
    let list = see("rows")
    for _ in 0..<12 where !(part("rows-item-40").exists && part("rows-item-40").isHittable) { list.swipeUp() }
    list.swipeUp()
    see("rows-item-40").tap()
    until("row 40 selected") { self.part("rows-item-40").isSelected }
    XCTAssertLessThanOrEqual(see("rows-item-40").frame.maxY, app.frame.maxY - 34)
    shot("list-end")
    for _ in 0..<14 where !(part("rows-item-1").exists && part("rows-item-1").isHittable) { list.swipeDown() }
    Thread.sleep(forTimeInterval: 1.5)
    let before = Int(see("refreshes").label.filter(\.isNumber))!
    let top = see("rows-item-1").coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
    top.press(forDuration: 0.05, thenDragTo: top.withOffset(CGVector(dx: 0, dy: 450)))
    until("one more refresh") { Int(self.part("refreshes").label.filter(\.isNumber))! > before }
  }

  func test06SheetClosesInEveryWay() {
    start()
    openSheet()
    shot("sheet-light")
    bigEnough(["sheet-close", "sheet-done", "sheet-cancel"])
    XCTAssertLessThanOrEqual(see("sheet-done").frame.maxY, app.frame.maxY - 34)
    see("sheet-cancel").tap()
    closeInEveryWay()
  }

  func test07ShortDragDoesNotClose() {
    start()
    openSheet()
    let before = see("sheet-title").frame.minY
    let title = see("sheet-title").coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.5))
    title.press(forDuration: 0.05, thenDragTo: title.withOffset(CGVector(dx: 0, dy: 40)), withVelocity: .slow, thenHoldForDuration: 0.4)
    Thread.sleep(forTimeInterval: 0.6)
    XCTAssertEqual(see("sheet-title").frame.minY, before, accuracy: 1)
  }

  func test08FieldAboveKeyboard() {
    start()
    openSheet()
    see("sheet-field").tap()
    let keyboard = app.keyboards.firstMatch
    XCTAssertTrue(keyboard.waitForExistence(timeout: 15), "No keyboard")
    Thread.sleep(forTimeInterval: 0.8)
    see("sheet-field").typeText("Oslo")
    until("Oslo in the field") { self.part("sheet-field").value as? String == "Oslo" }
    shot("sheet-keyboard")
    XCTAssertLessThanOrEqual(see("sheet-field").frame.maxY, keyboard.frame.minY)
    XCTAssertLessThanOrEqual(see("sheet-done").frame.maxY, keyboard.frame.minY)
    XCTAssertLessThan(keyboard.frame.minY - see("sheet-done").frame.maxY, 60, "A gap above the keyboard")
    see("sheet-done").tap()
    pageAnswers()
  }

  func test09TouchTargets() {
    start()
    bigEnough(["screen-try", "screen-rows", "screen-all", "press", "off", "open-sheet", "name", "note", "card-save"])
  }

  func test10DarkModeFollowsThePhone() {
    start()
    says("mode", "light mode")
    phone("dark")
    defer { phone("light") }
    says("mode", "dark mode")
    Thread.sleep(forTimeInterval: 0.5)
    shot("try-dark")
    openSheet()
    shot("sheet-dark")
    start("rows")
    shot("list-dark")
  }

  func test11LargeText() {
    let ids = ["mode", "presses", "press", "name"]
    start()
    let normal = ids.map { see($0).frame.height }
    // The largest size of the ordinary slider, then the largest of all.
    for (size, name, least) in [("UICTContentSizeCategoryXXXL", "xxxl", 1.0), ("UICTContentSizeCategoryAccessibilityXXXL", "ax5", 1.3)] {
      start(nil, ["-UIPreferredContentSizeCategoryName", size])
      shot("try-text-\(name)")
      for (id, was) in zip(ids, normal) {
        let frame = see(id).frame
        XCTAssertGreaterThanOrEqual(frame.height, was * least, "\(id) did not grow at \(name)")
        XCTAssertGreaterThanOrEqual(frame.minX, 0, id)
        XCTAssertLessThanOrEqual(frame.maxX, app.frame.maxX, "\(id) runs off the side at \(name)")
      }
      until("open-sheet in reach") {
        if self.part("open-sheet").isHittable { return true }
        self.part("try").swipeUp()
        return false
      }
      openSheet()
      shot("sheet-text-\(name)")
      XCTAssertTrue(see("sheet-close").isHittable && see("sheet-done").isHittable, "Header or footer out of reach at \(name)")
      see("sheet-done").tap()
      until("the sheet gone") { !self.part("sheet-close").exists }
    }
  }

  func test12Everything() {
    start("all")
    for i in 1...9 {
      shot("everything-\(i)")
      let bottom = app.coordinate(withNormalizedOffset: CGVector(dx: 0.02, dy: 0.85))
      bottom.press(forDuration: 0.05, thenDragTo: bottom.withOffset(CGVector(dx: 0, dy: -560)), withVelocity: .default, thenHoldForDuration: 0.2)
    }
    XCTAssertEqual(app.state, .runningForeground)
  }

  /// Run by itself, after the workflow has turned "Reduce Motion" on.
  func testReduceMotion() {
    XCTAssertTrue(UIAccessibility.isReduceMotionEnabled, "Reduce Motion is not on, so this proves nothing")
    start()
    closeInEveryWay()
  }
}
