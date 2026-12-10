export default function HydrationCleanup() {
  const cleanupScript = `
    (function () {
      function removeExtensionAttributes(root) {
        if (!root) return;

        function clean(element) {
          if (!element || !element.attributes) return;
          Array.from(element.attributes).forEach(function (attribute) {
            var name = attribute.name;
            if (
              name === "bis_skin_checked" ||
              name === "bis_register" ||
              name.indexOf("webcrx") === 0 ||
              name.indexOf("__processed_") === 0
            ) {
              element.removeAttribute(name);
            }
          });
        }

        clean(root);
        if (root.querySelectorAll) {
          root.querySelectorAll("*").forEach(clean);
        }
      }

      removeExtensionAttributes(document.documentElement);

      if (document.documentElement) {
        var observer = new MutationObserver(function () {
          removeExtensionAttributes(document.documentElement);
        });
        observer.observe(document.documentElement, {
          attributes: true,
          childList: true,
          subtree: true
        });
      }
    })();
  `;

  return <script dangerouslySetInnerHTML={{ __html: cleanupScript }} />;
}
