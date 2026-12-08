#!/usr/bin/env python3
"""
Generate offline Icelandic MP3 audio clips for Grunnskólahæfni using Piper TTS.
Reads a Piper binary + ONNX voice model (is_IS-salka-medium or is_IS-bui-medium)
and outputs compressed MP3 files + manifest.json into public/audio/.
"""

import argparse
import json
import os
import subprocess
import tempfile
from pathlib import Path

PHRASES = {
    # 32 Icelandic letters (spoken naturally with sound hint or letter name)
    "letter_a": "A, eins og í api.",
    "letter_aa": "Á, eins og í á.",
    "letter_b": "B, eins og í bíll.",
    "letter_d": "D, eins og í dreki.",
    "letter_edh": "Eð, eins og í blað.",
    "letter_e": "E, eins og í epli.",
    "letter_ee": "É, eins og í ég.",
    "letter_f": "F, eins og í fiskur.",
    "letter_g": "G, eins og í glas.",
    "letter_h": "H, eins og í hús.",
    "letter_i": "I, eins og í iglu.",
    "letter_ii": "Í, eins og í ís.",
    "letter_j": "J, eins og í jarðarber.",
    "letter_k": "K, eins og í köttur.",
    "letter_l": "L, eins og í ljón.",
    "letter_m": "M, eins og í mús.",
    "letter_n": "N, eins og í nef.",
    "letter_o": "O, eins og í ormur.",
    "letter_oo": "Ó, eins og í ósk.",
    "letter_p": "P, eins og í pera.",
    "letter_r": "R, eins og í rós.",
    "letter_s": "S, eins og í sól.",
    "letter_t": "T, eins og í tungl.",
    "letter_u": "U, eins og í ugla.",
    "letter_uu": "Ú, eins og í úr.",
    "letter_v": "V, eins og í vagn.",
    "letter_x": "Ex, eins og í kex.",
    "letter_y": "Ypsilon, eins og í yfir.",
    "letter_yy": "Ý, eins og í ýta.",
    "letter_thorn": "Þorn, eins og í þruma.",
    "letter_ae": "Æ, eins og í ævintýri.",
    "letter_oe": "Ö, eins og í önd.",
    # Short letter names for WordBuilder tile taps
    "char_a": "A",
    "char_aa": "Á",
    "char_b": "Bé",
    "char_d": "Dé",
    "char_edh": "Eð",
    "char_e": "E",
    "char_ee": "É",
    "char_f": "Eff",
    "char_g": "Gé",
    "char_h": "Há",
    "char_i": "I",
    "char_ii": "Í",
    "char_j": "Joð",
    "char_k": "Ká",
    "char_l": "Ell",
    "char_m": "Emm",
    "char_n": "Enn",
    "char_o": "O",
    "char_oo": "Ó",
    "char_p": "Pé",
    "char_r": "Err",
    "char_s": "Ess",
    "char_t": "Té",
    "char_u": "U",
    "char_uu": "Ú",
    "char_v": "Vaff",
    "char_x": "Ex",
    "char_y": "Ypsilon",
    "char_yy": "Ý",
    "char_thorn": "Þorn",
    "char_ae": "Æ",
    "char_oe": "Ö",
    # Words for WordBuilder
    "word_sol": "Sól",
    "word_hus": "Hús",
    "word_mus": "Mús",
    "word_ros": "Rós",
    "word_api": "Api",
    "word_kyr": "Kýr",
    "word_nef": "Nef",
    "word_bok": "Bók",
    "word_dyr": "Dýr",
    "word_egg": "Egg",
    "word_lim": "Lím",
    "word_net": "Net",
    "word_ond": "Önd",
    "word_bill": "Bíll",
    "word_kisa": "Kisa",
    "word_ljon": "Ljón",
    "word_kaka": "Kaka",
    "word_epli": "Epli",
    "word_pera": "Pera",
    "word_fugl": "Fugl",
    "word_bord": "Borð",
    "word_hjol": "Hjól",
    "word_skor": "Skór",
    "word_tonn": "Tönn",
    "word_blom": "Blóm",
    "word_bref": "Bréf",
    "word_glas": "Glas",
    "word_lamb": "Lamb",
    "word_mani": "Máni",
    "word_vagn": "Vagn",
    "word_batur": "Bátur",
    "word_bolti": "Bolti",
    "word_bjorn": "Björn",
    "word_snjor": "Snjór",
    "word_tungl": "Tungl",
    "word_stoll": "Stóll",
    "word_kottur": "Köttur",
    "word_hundur": "Hundur",
    "word_fiskur": "Fiskur",
    "word_hestur": "Hestur",
    "word_hvalur": "Hvalur",
    "word_kerti": "Kerti",
    "word_dreki": "Dreki",
    # Rhyme & syllable words (Áfangi 2)
    "word_ljos": "Ljós",
    "word_fill": "Fíll",
    "word_tre": "Tré",
    "word_kne": "Kné",
    "word_baka": "Baka",
    "word_skegg": "Skegg",
    "word_hottur": "Höttur",
    "word_gestur": "Gestur",
    "word_sky": "Ský",
    "word_by": "Bý",
    "word_isbjorn": "Ísbjörn",
    "word_banani": "Banani",
    "word_jardarber": "Jarðarber",
    "word_slokkvibill": "Slökkvibíll",
    "word_regnbogi": "Regnbogi",
    "word_fidrildi": "Fiðrildi",
    "word_risaedla": "Risaeðla",
    "word_aevintyri": "Ævintýri",
    "word_sukkuladi": "Súkkulaði",
    "word_kartoflur": "Kartöflur",
    "word_apelsina": "Apelsína",
    "word_giraffi": "Gíraffi",
    "word_krokodill": "Krókódíll",
    # Numbers 0-10
    "num_0": "Núll",
    "num_1": "Einn",
    "num_2": "Tveir",
    "num_3": "Þrír",
    "num_4": "Fjórir",
    "num_5": "Fimm",
    "num_6": "Sex",
    "num_7": "Sjö",
    "num_8": "Átta",
    "num_9": "Níu",
    "num_10": "Tíu",
    # Compound word parts & full compounds (Áfangi 3)
    "word_gleraugu": "Gleraugu",
    "word_solgleraugu": "Sólgleraugu",
    "word_kall": "Kall",
    "word_snjokall": "Snjókall",
    "word_is": "Ís",
    "word_eldur": "Eldur",
    "word_fjall": "Fjall",
    "word_eldfjall": "Eldfjall",
    "word_regn": "Regn",
    "word_bogi": "Bogi",
    "word_solblom": "Sólblóm",
    "word_husbill": "Húsbíll",
    "word_geimur": "Geimur",
    "word_skip": "Skip",
    "word_geimskip": "Geimskip",
    "word_bursti": "Bursti",
    "word_tannbursti": "Tannbursti",
    "word_flug": "Flug",
    "word_vel": "Vél",
    "word_flugvel": "Flugvél",
    "word_jord": "Jörð",
    "word_ber": "Ber",
    "word_vatn": "Vatn",
    "word_melona": "Melóna",
    "word_vatnsmelona": "Vatnsmelóna",
    "word_risi": "Risi",
    "word_edla": "Eðla",
    "word_segl": "Segl",
    "word_seglbatur": "Seglbátur",
    "word_postur": "Póstur",
    "word_kassi": "Kassi",
    "word_postkassi": "Póstkassi",
    # Weekdays
    "day_manudagur": "Mánudagur",
    "day_thridjudagur": "Þriðjudagur",
    "day_midvikudagur": "Miðvikudagur",
    "day_fimmtudagur": "Fimmtudagur",
    "day_fostudagur": "Föstudagur",
    "day_laugardagur": "Laugardagur",
    "day_sunnudagur": "Sunnudagur",
    # Icelandic coins
    "coin_1": "Ein króna",
    "coin_5": "Fimm krónur",
    "coin_10": "Tíu krónur",
    "coin_50": "Fimmtíu krónur",
    "coin_100": "Hundrað krónur",
    # Praise & retry
    "praise_1": "Vel gert!",
    "praise_2": "Frábært!",
    "praise_3": "Snilld!",
    "praise_4": "Þú náðir því!",
    "praise_5": "Glæsilegt!",
    "retry_1": "Prófaðu aftur!",
    "retry_2": "Næstum því!",
    # Game prompts & numbers
    "prompt_letter_hunt": "Finndu stafinn!",
    "prompt_word_builder": "Smíðaðu orðið!",
    "prompt_ten_friends": "Hvað vantar upp í tíu?",
    "prompt_math": "Hvað er svarið?",
    "prompt_memory": "Finndu pörin sem passa saman!",
    "prompt_rhyme": "Hvaða orð rímar við þetta?",
    "prompt_syllables": "Hversu mörg atkvæði eru í orðinu? Klappaðu á trommuna!",
    "prompt_robot": "Raðaðu örvunum til að leiða vélmennið að fjársjóðnum!",
    "prompt_compound": "Hvaða samsetta orð kemur úr töfrapottinum?",
    "prompt_clock": "Stilltu klukkuna á réttan tíma!",
    "prompt_days": "Finndu rétta vikudaginn!",
    "prompt_shop": "Borgaðu með íslenskum krónum í sjoppunni!",
    "prompt_tracing": "Teiknaðu stafinn með fingrinum eða penna!",
    "robot_key_needed": "Þú þarft lykilinn fyrst!",
    "robot_bump": "Úps! Reyndu aðra leið!",
    "round_done": "Frábær umferð! Þú vannst þér inn stjörnur!",
}

HOUR_WORDS_NEUTER = [
    (1, "eitt"),
    (2, "tvö"),
    (3, "þrjú"),
    (4, "fjögur"),
    (5, "fimm"),
    (6, "sex"),
    (7, "sjö"),
    (8, "átta"),
    (9, "níu"),
    (10, "tíu"),
    (11, "ellefu"),
    (12, "tólf"),
]
for _num, _word in HOUR_WORDS_NEUTER:
    PHRASES[f"clock_h_{_num}"] = f"Klukkan er {_word}"
    PHRASES[f"clock_half_{_num}"] = f"Klukkan er hálf {_word}"
    PHRASES[f"clock_qpast_{_num}"] = f"Korter yfir {_word}"
    PHRASES[f"clock_qto_{_num}"] = f"Korter í {_word}"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--piper", required=True, help="Path to piper executable")
    parser.add_argument("--model", required=True, help="Path to .onnx voice model")
    parser.add_argument("--out", default="public/audio", help="Output audio directory")
    parser.add_argument("--force", action="store_true", help="Regenerate existing MP3 files")
    args = parser.parse_args()

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    generated_keys: list[str] = []

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)
        for key, text in PHRASES.items():
            wav_path = tmp / f"{key}.wav"
            mp3_path = out_dir / f"{key}.mp3"

            if not args.force and mp3_path.exists():
                generated_keys.append(key)
                continue

            subprocess.run(
                [args.piper, "--model", args.model, "--output_file", str(wav_path)],
                input=text.encode("utf-8"),
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=True,
            )
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    str(wav_path),
                    "-ac",
                    "1",
                    "-ar",
                    "22050",
                    "-b:a",
                    "48k",
                    str(mp3_path),
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=True,
            )
            generated_keys.append(key)

    manifest = {"voice": os.path.basename(args.model), "keys": sorted(generated_keys)}
    (out_dir / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"Generated {len(generated_keys)} Icelandic audio clips in {out_dir}")


if __name__ == "__main__":
    main()
