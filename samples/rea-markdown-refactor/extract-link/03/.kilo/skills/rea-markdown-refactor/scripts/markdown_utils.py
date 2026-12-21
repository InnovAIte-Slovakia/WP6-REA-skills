#!/usr/bin/env python3
"""
Shared utilities for markdown refactoring operations.

This module provides common functions for:
- Heading shift detection and application
- Relative link fixing between source and target locations
"""

import os
import re
from pathlib import Path


def detect_heading_shift(content: str) -> int:
    """
    Detect the first heading level in the content and calculate shift to make it H1.
    
    Args:
        content: The markdown content to analyze
        
    Returns:
        The heading shift value (negative for demotion, positive for promotion)
    """
    match = re.search(r'^(#{1,6})\s+(.+)$', content, re.MULTILINE)
    if not match:
        return 0
    
    first_level = len(match.group(1))
    return 1 - first_level


def apply_heading_shift(content: str, shift: int) -> str:
    """Apply heading shift to all headings in content."""
    def replace_heading(match):
        level = len(match.group(1))
        text = match.group(2)
        new_level = level + shift
        
        if new_level < 1 or new_level > 6:
            return match.group(0)
        
        return '#' * new_level + ' ' + text
    
    return re.sub(r'^(#{1,6})\s+(.+)$', replace_heading, content, flags=re.MULTILINE)


def resolve_to_absolute(relative_path: str, source_file: str) -> str:
    """Resolve relative path to absolute based on source file location."""
    source_dir = str(Path(source_file).parent)
    abs_path = (Path(source_dir) / relative_path).resolve()
    return str(abs_path)


def make_relative_to_target(abs_path: str, target_file: str) -> str:
    """Make absolute path relative to target file's directory."""
    target_dir = str(Path(target_file).parent.resolve())
    return os.path.relpath(abs_path, target_dir)


def fix_links(content: str, source_path: str, target_path: str) -> str:
    """Fix relative links when moving content to a new location."""
    def adjust_link(match):
        prefix = match.group(1)
        link = match.group(2)
        suffix = match.group(3)
        
        # Skip anchors, external links, absolute paths
        if link.startswith('#') or link.startswith('http') or link.startswith('mailto:') or link.startswith('/'):
            return match.group(0)
        
        # Resolve to absolute, then make relative to target
        abs_path = resolve_to_absolute(link, source_path)
        new_relative = make_relative_to_target(abs_path, target_path)
        
        return prefix + new_relative + suffix
    
    return re.sub(r'(\]\()([^\)]+)(\))', adjust_link, content)


def detect_context_shift(target_content: str, placeholder_marker: str) -> int:
    """
    Detect heading shift based on the context where placeholder is located.
    
    Finds the heading level just before the placeholder and calculates
    the shift needed to make the first source heading fit under it.
    """
    placeholder_pattern = re.escape(placeholder_marker)
    match = re.search(r'^(.*?)' + placeholder_pattern + r'\s*$', target_content, re.MULTILINE)
    if not match:
        return 0
    
    before_text = match.group(1)
    heading_match = re.search(r'^(#{1,6})\s+', before_text, re.MULTILINE)
    if not heading_match:
        return 0
    
    context_level = len(heading_match.group(1))
    return context_level - 1