
(function () {
    "use strict";

    // =====================================================
    // VELIDEAS COOKIE CONSENT MANAGER
    // =====================================================

    const CONFIG = {
        gtmId: "GTM-KNNH97L2",
        storageKey: "velideas_cookie_consent",
        consentVersion: "1.1",
        validityDays: 180,
        privacyPolicy: "/privacy-policy.html"
    };

    const DEFAULT_CONSENT = {
        necessary: true,
        analytics: false,
        marketing: false
    };

    let consent = null;
    let bannerCreated = false;
    let gtmLoaded = false;

    // =====================================================
    // STORAGE: READ CONSENT
    // =====================================================

    function readConsent() {
        try {
            const saved = localStorage.getItem(CONFIG.storageKey);

            if (!saved) return null;

            const parsed = JSON.parse(saved);

            if (
                parsed.version !== CONFIG.consentVersion ||
                !parsed.categories ||
                !parsed.expiresAt ||
                Date.now() >= parsed.expiresAt
            ) {
                localStorage.removeItem(CONFIG.storageKey);
                return null;
            }

            return {
                necessary: true,
                analytics: parsed.categories.analytics === true,
                marketing: parsed.categories.marketing === true
            };

        } catch (error) {
            console.warn("Velideas: Unable to read consent.", error);
            return null;
        }
    }

    // =====================================================
    // STORAGE: SAVE CONSENT
    // =====================================================

    function saveConsent(preferences) {

        consent = {
            necessary: true,
            analytics: preferences.analytics === true,
            marketing: preferences.marketing === true
        };

        const record = {
            version: CONFIG.consentVersion,
            categories: consent,
            updatedAt: new Date().toISOString(),
            expiresAt: Date.now() +
                (CONFIG.validityDays * 24 * 60 * 60 * 1000)
        };

        try {
            localStorage.setItem(
                CONFIG.storageKey,
                JSON.stringify(record)
            );
        } catch (error) {
            console.warn("Velideas: Unable to save consent.", error);
        }

        // Update Google before loading optional tags.
        updateGoogleConsent();

        // Load GTM only when at least one optional
        // category has been accepted.
        loadGoogleTagManager();

        // Activate scripts whose categories are accepted.
        activatePermittedScripts();

        closeBanner();
        showSettingsButton();
    }

    // =====================================================
    // GOOGLE CONSENT MODE V2
    // =====================================================

    function updateGoogleConsent() {

        if (typeof window.gtag !== "function") {
            console.warn(
                "Velideas: Google Consent Mode is not initialized."
            );
            return;
        }

        const analyticsAllowed = consent?.analytics === true;
        const marketingAllowed = consent?.marketing === true;

        window.gtag("consent", "update", {

            analytics_storage:
                analyticsAllowed ? "granted" : "denied",

            ad_storage:
                marketingAllowed ? "granted" : "denied",

            ad_user_data:
                marketingAllowed ? "granted" : "denied",

            ad_personalization:
                marketingAllowed ? "granted" : "denied",

            functionality_storage: "denied",
            personalization_storage: "denied",
            security_storage: "granted"
        });
    }

    // =====================================================
    // GOOGLE TAG MANAGER
    // =====================================================

    function loadGoogleTagManager() {

        if (!consent) return;

        if (!consent.analytics && !consent.marketing) return;

        if (
            gtmLoaded ||
            window.velideasGTMLoaded
        ) return;

        window.dataLayer = window.dataLayer || [];

        window.dataLayer.push({
            "gtm.start": new Date().getTime(),
            event: "gtm.js"
        });

        const script = document.createElement("script");

        script.async = true;

        script.src =
            "https://www.googletagmanager.com/gtm.js?id=" +
            encodeURIComponent(CONFIG.gtmId);

        script.onload = function () {
            gtmLoaded = true;
            window.velideasGTMLoaded = true;
        };

        script.onerror = function () {
            console.error(
                "Velideas: Google Tag Manager failed to load."
            );
            gtmLoaded = false;
            window.velideasGTMLoaded = false;
        };

        document.head.appendChild(script);
    }

    // =====================================================
    // THIRD-PARTY SCRIPT ACTIVATION
    //
    // Example:
    // <script type="text/plain"
    //         data-consent-category="analytics"
    //         src="example.js"></script>
    // =====================================================

    function activatePermittedScripts() {

        if (!consent) return;

        const scripts = document.querySelectorAll(
            'script[type="text/plain"][data-consent-category]'
        );

        scripts.forEach(function (oldScript) {

            const category = oldScript.dataset.consentCategory;

            if (
                !["necessary", "analytics", "marketing"].includes(category)
            ) {
                return;
            }

            if (consent[category] !== true) return;

            if (oldScript.dataset.activated === "true") return;

            const newScript = document.createElement("script");

            Array.from(oldScript.attributes).forEach(function (attribute) {

                if (
                    attribute.name !== "type" &&
                    attribute.name !== "data-consent-category" &&
                    attribute.name !== "data-activated"
                ) {
                    newScript.setAttribute(
                        attribute.name,
                        attribute.value
                    );
                }
            });

            newScript.textContent = oldScript.textContent;

            oldScript.dataset.activated = "true";

            oldScript.parentNode.replaceChild(
                newScript,
                oldScript
            );
        });
    }

    // =====================================================
    // BANNER STYLES
    // =====================================================

    function injectStyles() {

        if (document.getElementById("velideas-cookie-styles")) {
            return;
        }

        const style = document.createElement("style");

        style.id = "velideas-cookie-styles";

        style.textContent = `

        #velideas-cookie-banner,
        #velideas-cookie-settings {
            font-family: 'Public Sans', sans-serif;
            box-sizing: border-box;
        }

        #velideas-cookie-banner *,
        #velideas-cookie-settings * {
            box-sizing: border-box;
        }

        #velideas-cookie-banner {
            position: fixed;
            bottom: 20px;
            left: 20px;
            z-index: 999999;
            width: min(440px, calc(100% - 40px));
            padding: 25px;
            background: #FFFFFF;
            color: #20243A;
            border: 1px solid #E8EAF2;
            border-radius: 16px;
            box-shadow: 0 12px 45px rgba(32, 36, 58, 0.16);
            display: none;
            max-height: calc(100vh - 40px);
            overflow-y: auto;
        }

        #velideas-cookie-banner h3 {
            font-family: 'Fraunces', serif;
            font-size: 22px;
            font-weight: 500;
            margin: 0 0 10px;
            color: #20243A;
        }

        #velideas-cookie-banner p {
            color: #656C80;
            font-size: 13px;
            line-height: 1.7;
            margin: 0 0 18px;
        }

        #velideas-cookie-banner a {
            color: #384D8C;
            text-decoration: underline;
        }

        #velideas-cookie-banner button,
        #velideas-cookie-settings {
            font-family: 'Public Sans', sans-serif;
        }

        .vc-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 9px;
        }

        .vc-button {
            border: 1px solid #384D8C;
            border-radius: 7px;
            padding: 11px 14px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.2s ease,
                        color 0.2s ease,
                        opacity 0.2s ease;
        }

        .vc-button:focus-visible,
        #velideas-cookie-settings:focus-visible {
            outline: 3px solid #9298A8;
            outline-offset: 3px;
        }

        .vc-primary {
            background: #384D8C;
            color: #FFFFFF;
        }

        .vc-primary:hover {
            background: #293C73;
        }

        .vc-secondary {
            background: #FFFFFF;
            color: #384D8C;
        }

        .vc-secondary:hover {
            background: #F0F0F6;
        }

        .vc-text {
            border: none;
            background: transparent;
            color: #656C80;
            text-decoration: underline;
            padding: 10px 4px;
        }

        .vc-preferences {
            display: none;
            border-top: 1px solid #E8EAF2;
            margin-top: 18px;
            padding-top: 15px;
        }

        .vc-preference {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            padding: 12px 0;
            border-bottom: 1px solid #E8EAF2;
            font-size: 13px;
        }

        .vc-preference strong {
            color: #20243A;
        }

        .vc-preference small {
            display: block;
            color: #656C80;
            font-size: 11px;
            line-height: 1.5;
            margin-top: 4px;
        }

        .vc-preference input {
            width: 18px;
            height: 18px;
            flex-shrink: 0;
            accent-color: #384D8C;
            cursor: pointer;
        }

        .vc-preference input:disabled {
            cursor: not-allowed;
        }

        #velideas-cookie-settings {
            position: fixed;
            bottom: 15px;
            left: 15px;
            z-index: 999998;
            display: none;
            background: #FFFFFF;
            color: #384D8C;
            border: 1px solid #E8EAF2;
            border-radius: 30px;
            padding: 10px 15px;
            font-size: 11px;
            font-weight: 600;
            cursor: pointer;
            box-shadow: 0 3px 15px rgba(32,36,58,0.10);
        }

        #velideas-cookie-settings:hover {
            background: #F0F0F6;
        }

        @media (max-width: 480px) {

            #velideas-cookie-banner {
                left: 10px;
                bottom: 10px;
                width: calc(100% - 20px);
                padding: 20px;
                max-height: calc(100vh - 20px);
            }

            .vc-actions {
                flex-direction: column;
            }

            .vc-button {
                width: 100%;
                min-height: 42px;
            }
        }

        @media (prefers-reduced-motion: reduce) {
            .vc-button {
                transition: none;
            }
        }

        `;

        document.head.appendChild(style);
    }

    // =====================================================
    // CREATE COOKIE BANNER
    // =====================================================

    function createBanner() {

        if (bannerCreated) return;

        injectStyles();

        const banner = document.createElement("div");

        banner.id = "velideas-cookie-banner";

        banner.setAttribute("role", "dialog");
        banner.setAttribute("aria-modal", "false");
        banner.setAttribute("aria-labelledby", "vc-heading");
        banner.setAttribute("aria-describedby", "vc-description");

        banner.innerHTML = `

            <h3 id="vc-heading">Your privacy matters</h3>

            <p id="vc-description">
                Velideas uses necessary storage to make this website
                work. With your permission, we would also like to use
                analytics and marketing technologies to understand
                website usage, measure performance and improve our
                services.

                You can accept, reject or customise your preferences.
                Read our
                <a href="${CONFIG.privacyPolicy}">Privacy Policy</a>.
            </p>

            <div class="vc-actions">

                <button
                    type="button"
                    class="vc-button vc-primary"
                    id="vc-accept">
                    Accept All
                </button>

                <button
                    type="button"
                    class="vc-button vc-secondary"
                    id="vc-reject">
                    Reject Optional
                </button>

                <button
                    type="button"
                    class="vc-button vc-text"
                    id="vc-customise"
                    aria-expanded="false"
                    aria-controls="vc-preferences">
                    Customise
                </button>

            </div>

            <div
                class="vc-preferences"
                id="vc-preferences">

                <div class="vc-preference">
                    <div>
                        <strong>Necessary</strong>
                        <small>
                            Required for basic website functionality.
                            These cannot be disabled.
                        </small>
                    </div>

                    <input
                        type="checkbox"
                        checked
                        disabled
                        aria-label="Necessary storage always enabled">
                </div>

                <div class="vc-preference">
                    <div>
                        <strong>Analytics</strong>
                        <small>
                            Helps us understand website usage and
                            improve the visitor experience.
                        </small>
                    </div>

                    <input
                        type="checkbox"
                        id="vc-analytics"
                        aria-label="Allow analytics">
                </div>

                <div class="vc-preference">
                    <div>
                        <strong>Marketing</strong>
                        <small>
                            Used for advertising, marketing
                            measurement and personalisation.
                        </small>
                    </div>

                    <input
                        type="checkbox"
                        id="vc-marketing"
                        aria-label="Allow marketing">
                </div>

                <div class="vc-actions" style="margin-top: 15px;">

                    <button
                        type="button"
                        class="vc-button vc-primary"
                        id="vc-save">
                        Save Preferences
                    </button>

                </div>

            </div>
        `;

        document.body.appendChild(banner);

        bannerCreated = true;

        // ACCEPT ALL

        document.getElementById("vc-accept")
            .addEventListener("click", function () {

                saveConsent({
                    analytics: true,
                    marketing: true
                });

            });

        // REJECT OPTIONAL

        document.getElementById("vc-reject")
            .addEventListener("click", function () {

                saveConsent(DEFAULT_CONSENT);

            });

        // CUSTOMISE

        document.getElementById("vc-customise")
            .addEventListener("click", function () {

                const preferences =
                    document.getElementById("vc-preferences");

                const button =
                    document.getElementById("vc-customise");

                preferences.style.display = "block";

                button.setAttribute("aria-expanded", "true");

                document.getElementById("vc-analytics").checked =
                    consent?.analytics === true;

                document.getElementById("vc-marketing").checked =
                    consent?.marketing === true;

                document.getElementById("vc-analytics").focus();

            });

        // SAVE CUSTOM PREFERENCES

        document.getElementById("vc-save")
            .addEventListener("click", function () {

                saveConsent({

                    analytics:
                        document.getElementById("vc-analytics").checked,

                    marketing:
                        document.getElementById("vc-marketing").checked

                });

            });
    }

    // =====================================================
    // SHOW BANNER
    // =====================================================

    function showBanner() {

        createBanner();

        const banner =
            document.getElementById("velideas-cookie-banner");

        if (banner) {
            banner.style.display = "block";
        }

        const settings =
            document.getElementById("velideas-cookie-settings");

        if (settings) {
            settings.style.display = "none";
        }

        const firstButton =
            document.getElementById("vc-accept");

        if (firstButton) {
            firstButton.focus();
        }
    }

    // =====================================================
    // CLOSE BANNER
    // =====================================================

    function closeBanner() {

        const banner =
            document.getElementById("velideas-cookie-banner");

        if (banner) {
            banner.style.display = "none";
        }
    }

    // =====================================================
    // COOKIE SETTINGS BUTTON
    // =====================================================

    function showSettingsButton() {

        let button =
            document.getElementById("velideas-cookie-settings");

        if (!button) {

            button = document.createElement("button");

            button.id = "velideas-cookie-settings";
            button.type = "button";
            button.textContent = "Cookie settings";

            button.setAttribute(
                "aria-label",
                "Open cookie consent preferences"
            );

            button.addEventListener("click", openSettings);

            document.body.appendChild(button);
        }

        button.style.display = "block";
    }

    // =====================================================
    // REOPEN COOKIE PREFERENCES
    // =====================================================

    function openSettings() {

        createBanner();

        const preferences =
            document.getElementById("vc-preferences");

        const customiseButton =
            document.getElementById("vc-customise");

        preferences.style.display = "block";

        customiseButton.setAttribute("aria-expanded", "true");

        document.getElementById("vc-analytics").checked =
            consent?.analytics === true;

        document.getElementById("vc-marketing").checked =
            consent?.marketing === true;

        showBanner();

        document.getElementById("vc-analytics").focus();
    }

    // =====================================================
    // INITIALISE
    // =====================================================

    function initialise() {

        consent = readConsent();

        if (consent) {

            updateGoogleConsent();

            loadGoogleTagManager();

            activatePermittedScripts();

            showSettingsButton();

        } else {

            showBanner();

        }
    }

    // =====================================================
    // PUBLIC API
    // =====================================================

    window.VelideasConsent = {

        hasConsent: function (category) {

            if (category === "necessary") return true;

            return consent?.[category] === true;
        },

        getConsent: function () {

            return consent ? { ...consent } : null;
        },

        openSettings: openSettings,

        refresh: activatePermittedScripts

    };

    // =====================================================
    // START AFTER DOCUMENT BODY EXISTS
    // =====================================================

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initialise,
            { once: true }
        );

    } else {

        initialise();

    }

})();
