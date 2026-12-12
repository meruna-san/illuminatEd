
/*
 * ILLUMINATED — PDF READER
 *
 * Responsibilities:
 * - Validate uploaded PDF files.
 * - Extract selectable text locally.
 * - Enforce file, page, and text limits.
 * - Never upload original PDF files.
 *
 * PDF.js is loaded locally from ai/vendor/pdfjs/.
 */

(function () {
    "use strict";

    const MAX_FILES = 3;
    const MAX_FILE_SIZE = 5 * 1024 * 1024;
    const MAX_TOTAL_SIZE = 10 * 1024 * 1024;

    const MAX_PAGES_PER_FILE = 20;
    const MAX_TOTAL_PAGES = 40;
    const MAX_TEXT_LENGTH = 3000;

    const scriptURL =
        document.currentScript?.src ||
        new URL("ai/core/pdf-reader.js", document.baseURI).href;

    const pdfModuleURL = new URL(
        "../vendor/pdfjs/build/pdf.mjs",
        scriptURL
    ).href;

    const pdfWorkerURL = new URL(
        "../vendor/pdfjs/build/pdf.worker.mjs",
        scriptURL
    ).href;

    let pdfjsPromise = null;

    function validateFiles(files) {
        if (!Array.isArray(files) || files.length === 0) {
            throw new Error("Please select at least one PDF.");
        }

        if (files.length > MAX_FILES) {
            throw new Error(`You can upload up to ${MAX_FILES} PDFs.`);
        }

        let totalSize = 0;

        for (const file of files) {
            if (!file || typeof file.size !== "number") {
                throw new Error("An invalid file was selected.");
            }

            if (!file.name?.toLowerCase().endsWith(".pdf")) {
                throw new Error("Only PDF files are supported.");
            }

            if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
                throw new Error(
                    "Each PDF must be between 1 byte and 5 MB."
                );
            }

            totalSize += file.size;
        }

        if (totalSize > MAX_TOTAL_SIZE) {
            throw new Error("The combined PDF size exceeds 10 MB.");
        }
    }

    async function loadPDFJS() {
        if (!pdfjsPromise) {
            pdfjsPromise = import(pdfModuleURL)
                .then(pdfjs => {
                    if (
                        !pdfjs ||
                        typeof pdfjs.getDocument !== "function"
                    ) {
                        throw new Error("Invalid PDF reader library.");
                    }

                    pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerURL;

                    return pdfjs;
                })
                .catch(error => {
                    pdfjsPromise = null;
                    console.error("PDF.js loading error:", error);

                    throw new Error(
                        "The PDF reader could not be loaded."
                    );
                });
        }

        return pdfjsPromise;
    }

    async function extractOnePDF(file, pdfjs) {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);

        // Verify the actual file header. Do not trust MIME type alone.
        const header = new TextDecoder("latin1").decode(
            bytes.subarray(0, Math.min(bytes.length, 1024))
        );

        if (!header.includes("%PDF-")) {
            throw new Error(`${file.name} is not a valid PDF file.`);
        }

        const loadingTask = pdfjs.getDocument({
            data: bytes,
            isEvalSupported: false,
            stopAtErrors: true,
            useWasm: false
        });

        let pdf = null;

        try {
            pdf = await loadingTask.promise;

            if (
                !Number.isInteger(pdf.numPages) ||
                pdf.numPages < 1 ||
                pdf.numPages > MAX_PAGES_PER_FILE
            ) {
                throw new Error(
                    `${file.name} exceeds the ${MAX_PAGES_PER_FILE}-page limit.`
                );
            }

            const pages = [];

            for (
                let pageNumber = 1;
                pageNumber <= pdf.numPages;
                pageNumber++
            ) {
                const page = await pdf.getPage(pageNumber);

                try {
                    const content = await page.getTextContent();

                    const pageText = content.items
                        .filter(item =>
                            typeof item.str === "string"
                        )
                        .map(item => item.str)
                        .join(" ")
                        .replace(/\s+/g, " ")
                        .trim();

                    pages.push(pageText);
                } finally {
                    page.cleanup();
                }
            }

            return {
                text: pages.filter(Boolean).join("\n\n"),
                pages: pdf.numPages
            };

        } catch (error) {
            if (error instanceof Error && error.message) {
                throw error;
            }

            throw new Error(
                `Unable to read ${file.name}. It may be damaged or password-protected.`
            );

        } finally {
            try {
                if (pdf) {
                    await pdf.destroy();
                } else {
                    await loadingTask.destroy();
                }
            } catch {
                // Cleanup failure must not hide the original error.
            }
        }
    }

    async function extractFiles(fileList) {
        const files = Array.from(fileList || []);

        validateFiles(files);

        const pdfjs = await loadPDFJS();

        const documents = [];
        let totalPages = 0;
        let totalText = "";

        for (let index = 0; index < files.length; index++) {
            const result = await extractOnePDF(
                files[index],
                pdfjs
            );

            totalPages += result.pages;

            if (totalPages > MAX_TOTAL_PAGES) {
                throw new Error(
                    `Your PDFs exceed the ${MAX_TOTAL_PAGES}-page combined limit.`
                );
            }

            if (!result.text) {
                throw new Error(
                    `${files[index].name} has no selectable text. Scanned PDFs need OCR, which isn't supported yet.`
                );
            }

            documents.push(
                `DOCUMENT ${index + 1}\n${result.text}`
            );

            totalText = documents.join("\n\n");

            if (totalText.length > MAX_TEXT_LENGTH) {
                throw new Error(
                    "Your PDFs contain too much text. Please upload shorter sections."
                );
            }
        }

        return {
            text: totalText,
            fileCount: files.length,
            totalPages,
            characters: totalText.length
        };
    }

    // Small public API. Internal implementation stays private.
    window.IllumPDF = Object.freeze({
        extractFiles
    });

})();
