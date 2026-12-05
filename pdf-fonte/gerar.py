#!/usr/bin/env python3
"""Gera os PDFs do Di Garrocini (apresentação completa e rider técnico) e injeta o mapa de palco no index.html.

Uso:  python3 pdf-fonte/gerar.py
Precisa do Google Chrome instalado. Os contatos de contratação ficam em CONTATO abaixo."""
import os, re, subprocess, sys, tempfile
AQUI = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(AQUI)
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

# Preencha quando tiver. Vazio = o PDF mostra só o endereço do site.
CONTATO = {"whatsapp": "(41) 99156-6444", "email": "", "nome": "Eugênio Fim"}

def le(p): return open(os.path.join(AQUI, p), encoding="utf-8").read()

def bloco_contato():
    linhas = []
    if CONTATO["nome"]: linhas.append(f'<p><strong>{CONTATO["nome"]}</strong></p>')
    if CONTATO["whatsapp"]:
        num = re.sub(r"\D", "", CONTATO["whatsapp"])
        if len(num) <= 11: num = "55" + num
        linhas.append(f'<p>WhatsApp: <a href="https://wa.me/{num}">{CONTATO["whatsapp"]}</a></p>')
    if CONTATO["email"]: linhas.append(f'<p>E-mail: <a href="mailto:{CONTATO["email"]}">{CONTATO["email"]}</a></p>')
    linhas.append('<p>Disco, vídeo, fotos e rider técnico: <a href="https://digarrocini.tiartes.com.br/#shows" style="border-bottom:.2mm solid #d61f8e">digarrocini.tiartes.com.br</a></p>')
    return "\n".join(linhas)

def contato_curto():
    if not CONTATO["whatsapp"]: return ""
    num = re.sub(r"\D", "", CONTATO["whatsapp"])
    if len(num) <= 11: num = "55" + num
    return f' Dúvidas técnicas e contratação: <strong>{CONTATO["nome"]}</strong>, WhatsApp <a href="https://wa.me/{num}" style="border-bottom:.2mm solid #c0187f">{CONTATO["whatsapp"]}</a>.'

def monta(modo):
    h = le("apresentacao.html")
    if modo == "rider":
        h = re.sub(r"<!--@COMPLETO-->.*?<!--@/COMPLETO-->", "", h, flags=re.S)
    qr = re.sub(r"<\?xml.*?\?>", "", le("qr-site.svg"))
    h = h.replace("{{QR}}", qr).replace("{{PALCO}}", le("palco.svg")).replace("{{CONTATO}}", bloco_contato()).replace("{{CONTATO_CURTO}}", contato_curto())
    return h

def pdf(modo, saida):
    html = os.path.join(AQUI, f"_{modo}.html")
    open(html, "w", encoding="utf-8").write(monta(modo))
    perfil = tempfile.mkdtemp(prefix="chrome-pdf-")
    cmd = [CHROME, "--headless=new", "--disable-gpu", f"--user-data-dir={perfil}", "--no-pdf-header-footer",
           "--virtual-time-budget=25000", "--run-all-compositor-stages-before-draw",
           f"--print-to-pdf={saida}", "file://" + html]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=120)
    print(("ok  " if os.path.exists(saida) else "ERRO"), saida, os.path.getsize(saida) // 1024 if os.path.exists(saida) else 0, "KB")

def injeta_palco():
    p = os.path.join(SITE, "index.html"); s = open(p, encoding="utf-8").read()
    svg = le("palco.svg")
    novo = re.sub(r"(<!--palco:ini-->).*?(<!--palco:fim-->)", lambda m: m.group(1) + "\n" + svg + "\n" + m.group(2), s, flags=re.S)
    if novo != s: open(p, "w", encoding="utf-8").write(novo); print("ok   mapa de palco injetado no index.html")

if __name__ == "__main__":
    out = os.path.join(SITE, "apresentacao"); os.makedirs(out, exist_ok=True)
    pdf("completo", os.path.join(out, "Di-Garrocini-Pegadas-na-Trilha-apresentacao.pdf"))
    pdf("rider", os.path.join(out, "Di-Garrocini-rider-tecnico.pdf"))
    injeta_palco()
