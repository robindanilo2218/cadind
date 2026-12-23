# Carpeta de máquinas

Pon aquí el `.json` de cada máquina (el mismo que abre el visor). Puede ir suelto o en su propia carpeta:

```
maquinas/
├── index.json          ← la lista (la hace el script)
├── maquina1/maquina1.json
└── maquina2/maquina2.json
```

Después de agregar o quitar una máquina, rehaz la lista:

```
python3 tools/indice_maquinas.py
```

La app la muestra en **Máquinas y gabinetes › Elegir una máquina**.

**Ojo:** lo que pongas aquí lo puede descargar cualquiera que entre a la app. No pongas máquinas con datos que no quieras compartir. Para esas, usa el botón **Elegir carpeta…**, que las lee solo en tu aparato.
