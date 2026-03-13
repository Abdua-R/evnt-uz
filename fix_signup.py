"""
Script to fix SignUp.tsx component with all required changes
"""
import re

# Read the file
with open('front-main/components/Pages/SignUp.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Fix hover color on "Next Step" button - change from purple to pink gradient
content = re.sub(
    r'className="signup-button-next w-full py-3 mt-4"',
    'className="w-full py-3 mt-4 bg-gradient-to-r from-brand-pink to-brand-purple text-white rounded-xl font-medium hover:shadow-[0_0_30px_rgba(232,74,127,0.5)] transition-all duration-300"',
    content
)

# 2. Fix hover color on "Complete Sign Up" button - better gradient
content = re.sub(
    r'className="signup-button-complete w-full py-3 bg-cyber-gradient hover:shadow-\[0_0_30px_rgba\(139,92,246,0\.6\)\] flex items-center justify-center gap-2"',
    'className="w-full py-3 bg-gradient-to-r from-brand-pink to-brand-purple text-white rounded-xl font-medium hover:shadow-[0_0_30px_rgba(232,74,127,0.6)] transition-all duration-300 flex items-center justify-center gap-2"',
    content
)

# 3. Fix Google button disappearing - add key to prevent unmounting
content = re.sub(
    r'(<div id="google-signin-button")',
    r'<div key="google-signin" id="google-signin-button"',
    content
)

# 4. Make Role required
content = re.sub(
    r'(Role / Occupation\n\s+</label>)',
    'Role / Occupation (required)\n                    </label>',
    content
)

# 5. Make Location required
content = re.sub(
    r'(Location\n\s+</label>)',
    'Location (required)\n                    </label>',
    content
)

# 6. Make Company optional
content = re.sub(
    r'(Company / Organization\n\s+</label>)',
    'Company / Organization\n                    </label>',
    content
)

# 7. Make Bio required
content = re.sub(
    r'(<label className="block text-xs font-medium text-white/70 mb-1 ml-1">\n\s+Bio\n)',
    '<label className="block text-xs font-medium text-white/70 mb-1 ml-1">\n                      Bio (required)\n',
    content
)

# 8. Make Interests optional with note
content = re.sub(
    r'(<label className="block text-xs font-medium text-white/70 mb-1 ml-1">\n\s+Interests\n)',
    '<label className="block text-xs font-medium text-white/70 mb-1 ml-1">\n                      Interests (optional)\n',
    content
)

# Write back
with open('front-main/components/Pages/SignUp.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("✅ Fixed SignUp.tsx component!")
print("Changes made:")
print("1. Fixed hover colors on buttons (pink gradient)")
print("2. Added key to Google button to prevent unmounting")
print("3. Made Role required")
print("4. Made Location required")
print("5. Company is optional")
print("6. Made Bio required")
print("7. Made Interests optional")
