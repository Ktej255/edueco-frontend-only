import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RichTextEditor } from '@/components/RichTextEditor';

describe('RichTextEditor', () => {
  it('sanitizes malicious input when rendering markdown preview', async () => {
    const maliciousValue = 'Normal text <script>alert("xss")</script> and **bold**';
    const mockOnChange = jest.fn();

    render(<RichTextEditor value={maliciousValue} onChange={mockOnChange} />);

    // Click preview button
    const previewButton = screen.getByRole('button', { name: /Preview/i });
    await userEvent.click(previewButton);

    // Get the preview container
    const previewContainer = screen.getByText(/Normal text/i).closest('div');

    expect(previewContainer).toBeInTheDocument();

    // Ensure the strong tag is rendered from the **bold** markdown
    expect(previewContainer?.innerHTML).toContain('<strong>bold</strong>');

    // The script tag should be stripped by DOMPurify
    expect(previewContainer?.innerHTML).not.toContain('<script>');
    expect(previewContainer?.innerHTML).not.toContain('alert("xss")');
  });
});
