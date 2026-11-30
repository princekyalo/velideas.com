>
(function () {

    const root = document.documentElement;
    const toggle = document.getElementById("themeToggle");
    const icon = document.getElementById("themeIcon");
    const metaTheme = document.querySelector('meta[name="theme-color"]');

    const savedTheme = localStorage.getItem("velideas-theme");

    const systemDark = window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches;

    function applyTheme(theme) {

        root.setAttribute("data-theme", theme);

        const dark = theme === "dark";

        icon.textContent = dark ? "☀" : "☾";

        toggle.setAttribute(
            "aria-label",
            dark ? "Switch to light theme" : "Switch to dark theme"
        );

        toggle.setAttribute(
            "title",
            dark ? "Switch to light theme" : "Switch to dark theme"
        );

        metaTheme.setAttribute(
            "content",
            dark ? "#080A0F" : "#F0F0F6"
        );
    }

    applyTheme(savedTheme || (systemDark ? "dark" : "light"));

    toggle.addEventListener("click", function () {

        const current = root.getAttribute("data-theme");

        const next = current === "dark" ? "light" : "dark";

        localStorage.setItem("velideas-theme", next);

        applyTheme(next);

    });

})();