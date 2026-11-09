# ReelForge voice service (self-hosted, CPU)

- `POST /tts {text, lang}` → WAV. English preloaded; Yoruba, Hausa, Igbo and Nigerian Pidgin load on first use.
- `POST /stt` (16 kHz WAV) → `{text}`. Used for the dialogue-clarity check and voice input.
- Licence: the bundled voice weights are for non-commercial use only; the speech-recognition weights are Apache-2.0. See the model cards referenced in `app.py`.

Internal network only; 1 thread, `nice 10`.
