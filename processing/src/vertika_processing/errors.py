"""Erreurs du pipeline, classées selon l'action à mener (voir « Erreurs et reprises »)."""


class PipelineError(Exception):
    def __init__(self, code: str, detail: str = "") -> None:
        super().__init__(f"{code}: {detail}" if detail else code)
        self.code = code
        self.detail = detail


class PermanentError(PipelineError):
    """Inutile de réessayer : la tâche échoue et les crédits sont rendus."""


class TemporaryError(PipelineError):
    """Réessayer plus tard : la tâche repart en file (1, 4 puis 16 minutes)."""
