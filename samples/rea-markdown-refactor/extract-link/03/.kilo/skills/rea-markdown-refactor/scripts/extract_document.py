#!/usr/bin/env python3
"""
extract_document.py - Auto-detect heading shift and fix relative links for markdown extraction.

Usage:
    python extract_document.py --source source.md --target target.md --start 100 --end 200
    python extract_document.py --source source.md --target target.md --heading "## My Section"
"""

import argparse
import sys
from pathlib import Path

from markdown_utils import detect_heading_shift, apply_heading_shift, fix_links


def read_content_from_file(file_path: str, start: int = None, end: int = None) -> str:
    """Read content from file, optionally with line range."""
    content = Path(file_path).read_text()
    if start is not None and end is not None:
        lines = content.split('\n')
        return '\n'.join(lines[start-1:end])
    return content


def find_section_by_heading(content: str, heading: str) -> tuple:
    """Find a section in content by heading text."""
    import re
    lines = content.split('\n')
    heading_pattern = re.escape(heading)
    
    start_line = None
    end_line = None
    
    for i, line in enumerate(lines):
        if re.match(r'^' + heading_pattern + r'$', line):
            start_line = i + 1
            for j in range(i + 1, len(lines)):
                if re.match(r'^#{1,6}\s+', lines[j]):
                    end_line = j
                    break
            if end_line is None:
                end_line = len(lines) + 1
            break
    
    return start_line, end_line


def main():
    parser = argparse.ArgumentParser(
        description='Auto-detect heading shift and fix relative links for markdown extraction'
    )
    parser.add_argument('--source', '-s', required=True, help='Source file path')
    parser.add_argument('--target', '-t', required=True, help='Target file path')
    parser.add_argument('--start', type=int, help='Start line number (1-based)')
    parser.add_argument('--end', type=int, help='End line number (1-based)')
    parser.add_argument('--heading', help='Heading text to extract (exact match)')
    parser.add_argument('--shift', type=int, help='Heading shift value (auto-detected if not specified)')
    parser.add_argument('--output', '-o', help='Output file (default: overwrite target)')
    
    args = parser.parse_args()
    
    # Read content from source file
    content = Path(args.source).read_text()
    
    # Find section if heading specified
    if args.heading:
        start, end = find_section_by_heading(content, args.heading)
        if start is None:
            print(f"Error: Heading '{args.heading}' not found in source", file=sys.stderr)
            sys.exit(1)
        lines = content.split('\n')
        content = '\n'.join(lines[start-1:end])
        print(f"Found section at lines {start}-{end}", file=sys.stderr)
    elif args.start and args.end:
        lines = content.split('\n')
        content = '\n'.join(lines[args.start-1:args.end])
        print(f"Extracted lines {args.start}-{args.end}", file=sys.stderr)
    
    # Auto-detect heading shift if not specified
    if args.shift is None:
        shift = detect_heading_shift(content)
        print(f"Auto-detected heading shift: {shift}", file=sys.stderr)
    else:
        shift = args.shift
    
    # Apply heading shift
    if shift != 0:
        content = apply_heading_shift(content, shift)
        print(f"Applied heading shift: {shift}", file=sys.stderr)
    
    # Always fix relative links when extracting to a different location
    if args.source != args.target:
        content = fix_links(content, args.source, args.target)
        print(f"Fixed links: {args.source} -> {args.target}", file=sys.stderr)
    
    # Output result
    output_path = args.output or args.target
    Path(output_path).write_text(content)
    print(f"Output written to: {output_path}", file=sys.stderr)


if __name__ == '__main__':
    main()