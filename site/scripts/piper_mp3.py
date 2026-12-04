"""Fabrique les fichiers MP3 des répliques de Lumen avec Piper.

Ce script est appelé par generer-voix.mjs (ne pas le lancer à la main).
Il reçoit sur son entrée standard un JSON :
  { "modele": "...onnx", "locuteur": 1, "lenteur": 1.08, "dossier": "...",
    "repliques": [ { "id": "...", "texte": "...", "fichier": "....mp3" } ] }
et écrit pour chaque réplique une ligne JSON : { "id": "...", "duree": 3.42 }.

Il a besoin de : piper-tts, numpy et soundfile (à installer dans un
environnement Python à part, voir le README).
"""
import json
import sys

import numpy as np
import soundfile as sf
from piper_tts import PiperVoice, SynthesisConfig

demande = json.load(sys.stdin)
voix = PiperVoice.load(demande["modele"])
reglage = SynthesisConfig(speaker_id=demande["locuteur"], length_scale=demande["lenteur"])
frequence = voix.config.sample_rate  # 22 050 Hz pour la voix « pierre »
pause = np.zeros(int(frequence * 0.12), dtype=np.float32)  # petit silence au début et à la fin
respiration = np.zeros(int(frequence * 0.28), dtype=np.float32)  # silence entre deux phrases

for replique in demande["repliques"]:
    # Piper renvoie un morceau de son par phrase : on les met bout à bout
    morceaux = [m.audio_float_array for m in voix.synthesize(replique["texte"], syn_config=reglage)]
    avec_respirations = []
    for i, morceau in enumerate(morceaux):
        if i > 0:
            avec_respirations.append(respiration)
        avec_respirations.append(morceau)
    son = np.concatenate([pause, *avec_respirations, pause])
    # Même volume pour toutes les répliques : le plus fort passage à 90 %
    crete = float(np.max(np.abs(son))) or 1.0
    son = son * (0.9 / crete)
    # MP3 mono, débit d'environ 32 kb/s : léger, et bien assez pour une voix
    sf.write(
        f'{demande["dossier"]}/{replique["fichier"]}',
        son,
        frequence,
        format="MP3",
        subtype="MPEG_LAYER_III",
        compression_level=0.85,
    )
    print(json.dumps({"id": replique["id"], "duree": round(len(son) / frequence, 2)}), flush=True)
