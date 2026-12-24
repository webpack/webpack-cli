<!DOCTYPE html>
<html>
    <head>
        <meta charset="utf-8" />
        <title>Webpack App</title>
        <link rel="stylesheet" href="./src/styles.<%= styleExtension %>" />
        <script defer src="<%= entryPoint %>"></script>
    </head>
    <body>
        <h1>Hello world!</h1>
        <h2>Tip: Check your console</h2>
    </body>
    <% if (workboxWebpackPlugin) { %>
    <script>
        // The service worker is generated only by the production build
        if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
            window.addEventListener("load", () => {
                navigator.serviceWorker
                    .register("service-worker.js")
                    .then((registration) => {
                        console.log("Service Worker registered: ", registration);
                    })
                    .catch((registrationError) => {
                        console.error("Service Worker registration failed: ", registrationError);
                    });
            });
        }
    </script><% } %>
</html>
