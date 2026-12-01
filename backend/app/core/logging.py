import logging
import sys
from app.config import settings


def setup_logging():
    logging.basicConfig(
        level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
        format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
        handlers=[logging.StreamHandler(sys.stdout)],
    )
    logger = logging.getLogger("civiclens")
    logger.info("Structured logging initialized for %s (%s mode)", settings.APP_NAME, settings.ENV)
    return logger


logger = setup_logging()
