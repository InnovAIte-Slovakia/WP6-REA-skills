#!/usr/bin/env python3
"""
inline_document.py - Inline a markdown file's content into another file.

Usage:
    python inline_document.py --target target.md --source path/to/include.md
    python inline_document.py --target target.md --source path/to/include.md --shift 2
    python inline_document.py --target target.md --source path/to/include.md --auto-shift
"""

import argparse
import re
import sys
from pathlib import Path

from markdown_utils import apply_heading_shift, fix_links, detect_context_shift


def find_placeholder(target_file: str) -> tuple:
    """Find the inline-document placeholder in target file."""
    content = Path(target_file).read_text()
    
    match = re.search(r'<!--\s*rea-markdown-inline-document:\s*([^\s]+)\s*-->', content)
    if not match:
        return None, None
    
    return match.start(), match.group(1)


def inline_document(target_file: str, source_file: str, shift: int = None, auto_shift: bool = False) -> str:
    """Inline source file content into target file at placeholder."""
    target_content = Path(target_file).read_text()
    source_content = Path(source_file).read_text()
    
    # Auto-detect shift if requested
    if auto_shift and shift is None:
        placeholder_pattern = '<!-- rea-markdown-inline-document: ' + re.escape(source_file) + ' -->'
        shift = detect_context_shift(target_content, placeholder_pattern)
        print(f"Auto-detected context shift: {shift}", file=sys.stderr)
    
    # Apply heading shift
    if shift is not None and shift != 0:
        source_content = apply_heading_shift(source_content, shift)
        print(f"Applied heading shift: {shift}", file=sys.stderr)
    
    # Fix relative links
    if source_file != target_file:
        source_content = fix_links(source_content, source_file, target_file)
        print(f"Fixed links: {source_file} -> {target_file}", file=sys.stderr)
    
    # Replace placeholder with content
    placeholder = f'<!-- rea-markdown-inline-document: {source_file} -->'
    end_marker = '<!-- rea-markdown-inline-document-end -->'
    
    if end_marker in target_content:
        pattern = re.compile(
            re.escape(placeholder) + r'\s*\n' + r'(.*?)' + re.escape(end_marker),
            re.DOTALL
        )
        result = pattern.sub(
            placeholder + '\n' + source_content + '\n' + end_marker,
            target_content
        )
    else:
        result = target_content.replace(placeholder, placeholder + '\n' + source_content)
    
    return result


def main():
    parser = argparse.ArgumentParser(
        description='Inline a markdown file into another at placeholder'
    )
    parser.add_argument('--target', '-t', required=True, help='Target file with placeholder')
    parser.add_argument('--source', '-s', help='Source file to inline (or auto-detect from placeholder)')
    parser.add_argument('--shift', type=int, help='Heading shift value')
    parser.add_argument('--auto-shift', action='store_true', help='Auto-detect shift from context')
    parser.add_argument('--output', '-o', help='Output file (default: overwrite target)')
    
    args = parser.parse_args()
    
    # Auto-detect source from placeholder if not specified
    if args.source is None:
        placeholder_line, source_file = find_placeholder(args.target)
        if source_file is None:
            print("Error: No placeholder found and --source not specified", file=sys.stderr)
            sys.exit(1)
        args.source = source_file
        print(f"Auto-detected source from placeholder: {args.source}", file=sys.stderr)
    
    # Perform inline
    result = inline_document(args.target, args.source, args.shift, args.auto_shift)
    
    # Write output
    output_path = args.output or args.target
    Path(output_path).write_text(result)
    print(f"Output written to: {output_path}", file=sys.stderr)


if __name__ == '__main__':
    main()