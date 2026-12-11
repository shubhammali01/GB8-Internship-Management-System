"""
GB8 Internship Management System - Backend Configuration Module
Imports the unified centralized configuration from root config.
"""
import os
import importlib.util

# Explicitly load the root config.py file to prevent circular self-import
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
_root_config_path = os.path.join(ROOT_DIR, 'config.py')

if os.path.exists(_root_config_path):
    _spec = importlib.util.spec_from_file_location("gb8_root_config", _root_config_path)
    _root_mod = importlib.util.module_from_spec(_spec)
    _spec.loader.exec_module(_root_mod)
    Config = getattr(_root_mod, 'Config')
    PROJECT_ROOT = getattr(_root_mod, 'PROJECT_ROOT', ROOT_DIR)
else:
    raise ImportError(f"Root configuration file not found at {_root_config_path}")

__all__ = ['Config', 'PROJECT_ROOT']

