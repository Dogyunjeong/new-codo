import UIKit

/// Gives the app its window. Apps built with Xcode 27 crash at launch without a scene delegate.
///
/// Expo 53 and React Native 0.79 still listen to the app delegate only, and iOS no longer calls
/// that for links and for going to the background or coming back, so this passes them on.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  private var appDelegate: AppDelegate? {
    UIApplication.shared.delegate as? AppDelegate
  }

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene else {
      return
    }

    showApp(in: windowScene, openedURL: connectionOptions.urlContexts.first?.url)
    self.scene(scene, openURLContexts: connectionOptions.urlContexts)
    connectionOptions.userActivities.forEach { self.scene(scene, continue: $0) }
  }

  private func showApp(in windowScene: UIWindowScene, openedURL: URL?) {
    if let runningWindow = appDelegate?.window {
      showAgain(runningWindow, in: windowScene)
      return
    }

    startApp(in: windowScene, openedURL: openedURL)
  }

  private func startApp(in windowScene: UIWindowScene, openedURL: URL?) {
    let newWindow = UIWindow(windowScene: windowScene)
    window = newWindow
    appDelegate?.startReactNative(in: newWindow, openedURL: openedURL)
  }

  /// iOS can drop the scene of an app in the background and connect a new one later.
  private func showAgain(_ runningWindow: UIWindow, in windowScene: UIWindowScene) {
    window = runningWindow
    runningWindow.windowScene = windowScene
    runningWindow.makeKeyAndVisible()
  }

  // MARK: Links

  func scene(_ scene: UIScene, openURLContexts urlContexts: Set<UIOpenURLContext>) {
    urlContexts.forEach { context in
      var options: [UIApplication.OpenURLOptionsKey: Any] = [.openInPlace: context.options.openInPlace]
      options[.sourceApplication] = context.options.sourceApplication
      options[.annotation] = context.options.annotation
      _ = appDelegate?.application(UIApplication.shared, open: context.url, options: options)
    }
  }

  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    _ = appDelegate?.application(UIApplication.shared, continue: userActivity) { _ in }
  }

  // MARK: Foreground and background

  func sceneDidBecomeActive(_ scene: UIScene) {
    appDelegate?.applicationDidBecomeActive(UIApplication.shared)
  }

  func sceneWillResignActive(_ scene: UIScene) {
    appDelegate?.applicationWillResignActive(UIApplication.shared)
  }

  func sceneWillEnterForeground(_ scene: UIScene) {
    appDelegate?.applicationWillEnterForeground(UIApplication.shared)
  }

  func sceneDidEnterBackground(_ scene: UIScene) {
    appDelegate?.applicationDidEnterBackground(UIApplication.shared)
  }
}
