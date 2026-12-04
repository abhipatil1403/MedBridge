# Interface translations

These local JSON dictionaries translate MedBridge interface copy into Arabic, French, German, Russian, Spanish, Portuguese, Uzbek, Kyrgyz, Swedish, Hindi, Bengali, Swahili, Hausa, Yoruba and Igbo. English uses the original source text. They were prepared with machine assistance and are not certified clinical translations.

`src/data/interface-strings.json` is the source catalogue. `TranslatedText`, `LocalizedInput` and `LocalizedTextarea` render translated interface copy through the language context. Unknown strings stay in their original language. Names, medical records, case messages and documents are not sent to translation services or modified by the language selector. Arabic sets the document direction to RTL.

The selector writes `medbridge_language`, a same-origin preference cookie. Server rendering loads only the selected dictionary; switching languages fetches that local dictionary and updates the interface without a page reload. No translation API key or runtime translation service is required.
