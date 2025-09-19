// Function to open URL based on toggle state
async function openUrl(url) {
  const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const openInNewTab = document.getElementById('newTabToggle').checked;
  
  if (openInNewTab) {
    return chrome.tabs.create({ url: url });
  } else {
    return chrome.tabs.update(currentTab.id, { url: url });
  }
}

// Function to open the latest archived version using archive.ph
async function openArchivePh(url) {
  const archiveUrl = `https://archive.ph/${encodeURIComponent(url)}`;
  const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const openInNewTab = document.getElementById('newTabToggle').checked;
  
  let targetTab;
  if (openInNewTab) {
    targetTab = await chrome.tabs.create({ url: archiveUrl });
  } else {
    await chrome.tabs.update(currentTab.id, { url: archiveUrl });
    targetTab = currentTab;
  }
  
  // Wait for the page to load and then inject script to check if we need to navigate
  chrome.scripting.executeScript({
    target: { tabId: targetTab.id },
    function: checkAndNavigateArchivePh,
    args: [url]
  });
}

// Function to open the latest archived version using Wayback Machine
async function openLatestArchive(url) {
  // Try using Wayback Machine instead of archive.ph for more reliable direct access
  const waybackUrl = `https://web.archive.org/web/${encodeURIComponent(url)}`;
  const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const openInNewTab = document.getElementById('newTabToggle').checked;
  
  let targetTab;
  if (openInNewTab) {
    targetTab = await chrome.tabs.create({ url: waybackUrl });
  } else {
    await chrome.tabs.update(currentTab.id, { url: waybackUrl });
    targetTab = currentTab;
  }
  
  // Wait for the page to load and then inject script to check if we need to navigate
  chrome.scripting.executeScript({
    target: { tabId: targetTab.id },
    function: checkAndNavigateWayback,
    args: [url]
  });
}

// Function to be injected into the Wayback Machine page
function checkAndNavigateWayback(originalUrl) {
  // Create and inject the overlay immediately
  const overlay = document.createElement('div');
  overlay.id = 'archiveLoaderOverlay';
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: rgba(255, 255, 255, 0.9);
    z-index: 9999;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    font-family: Arial, sans-serif;
  `;
  
  const spinner = document.createElement('div');
  spinner.style.cssText = `
    border: 6px solid #f3f3f3;
    border-top: 6px solid #4CAF50;
    border-radius: 50%;
    width: 40px;
    height: 40px;
    animation: spin 1s linear infinite;
  `;
  
  const text = document.createElement('div');
  text.textContent = 'Fetching your page...';
  text.style.cssText = `
    margin-top: 15px;
    font-size: 16px;
    color: #333;
    font-weight: 500;
  `;
  
  // Add CSS animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
  
  document.head.appendChild(style);
  overlay.appendChild(spinner);
  overlay.appendChild(text);
  document.body.appendChild(overlay);
  
  // Function to try to find and navigate to archive
  function tryFindArchive() {
    console.log('Attempting to find archive links...');
    console.log('Current URL:', window.location.href);
    console.log('Original URL:', originalUrl);
    
    // Check if we're already on an archived page (Wayback Machine automatically redirects to latest)
    if (window.location.href.includes('/web/') && !window.location.href.includes('/web/*/')) {
      console.log('Already on an archived page, removing overlay');
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
      return true;
    }
    
    // Look for the latest archive link on Wayback Machine
    let archiveUrl = null;
    const allLinks = document.querySelectorAll('a');
    console.log('Total links found:', allLinks.length);
    
    for (let i = 0; i < allLinks.length; i++) {
      const link = allLinks[i];
      const href = link.getAttribute('href');
      const text = link.textContent;
      
      if (href) {
        console.log(`Link ${i}: href="${href}", text="${text}"`);
        
        // Look for links that match the Wayback Machine archive pattern
        const match = href.match(/\/web\/(\d{14})\//);
        if (match) {
          archiveUrl = 'https://web.archive.org' + href;
          console.log('Found Wayback archive URL:', archiveUrl);
          break;
        }
      }
    }
    
    // If we found a URL, navigate directly to it
    if (archiveUrl) {
      console.log('Navigating to archive URL:', archiveUrl);
      
      // Remove the overlay first
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
      
      // Navigate directly to the archive URL
      window.location.href = archiveUrl;
      return true;
    } else {
      console.log('No archive links found in this attempt');
      return false;
    }
  }
  
  // Try multiple times with increasing delays
  setTimeout(() => tryFindArchive(), 3000);
  setTimeout(() => {
    if (!tryFindArchive()) {
      setTimeout(() => {
        if (!tryFindArchive()) {
          console.log('Failed to find archive after multiple attempts');
          // Remove the overlay if no archive found
          if (overlay.parentNode) {
            overlay.parentNode.removeChild(overlay);
          }
        }
      }, 2000);
    }
  }, 5000);
}

// Function to be injected into the archive.ph page
function checkAndNavigateArchivePh(originalUrl) {
  // Create and inject the loader overlay immediately
  const loaderOverlay = document.createElement('div');
  loaderOverlay.id = 'archiveLoaderOverlay';
  loaderOverlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: rgba(255, 255, 255, 0.9);
    z-index: 9999;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    font-family: Arial, sans-serif;
  `;
  
  const spinner = document.createElement('div');
  spinner.style.cssText = `
    border: 6px solid #f3f3f3;
    border-top: 6px solid #4CAF50;
    border-radius: 50%;
    width: 40px;
    height: 40px;
    animation: spin 1s linear infinite;
  `;
  
  const text = document.createElement('div');
  text.textContent = 'Fetching your page...';
  text.style.cssText = `
    margin-top: 15px;
    font-size: 16px;
    color: #333;
    font-weight: 500;
  `;
  
  const style = document.createElement('style');
  style.textContent = `
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
  
  document.head.appendChild(style);
  loaderOverlay.appendChild(spinner);
  loaderOverlay.appendChild(text);
  document.body.appendChild(loaderOverlay);

  const createCustomPopup = (data) => {
    const popupContainer = document.createElement('div');
    popupContainer.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0,0,0,0.6); z-index: 10000; display: flex;
        justify-content: center; align-items: center;
    `;

    const popupContent = document.createElement('div');
    popupContent.style.cssText = `
        background: white; padding: 25px; border-radius: 12px;
        width: 90%; max-width: 700px; max-height: 85vh;
        overflow-y: auto; box-shadow: 0 4px 20px rgba(0,0,0,0.25); position: relative;
    `;

    const closeButton = document.createElement('button');
    closeButton.innerHTML = '&times;';
    closeButton.style.cssText = `
        position: absolute; top: 10px; right: 15px; font-size: 28px;
        font-weight: bold; color: #888; background: none; border: none; cursor: pointer;
    `;
    closeButton.onclick = () => popupContainer.remove();

    const popupTitle = document.createElement('h2');
    popupTitle.textContent = 'Archived Versions Found';
    popupTitle.style.cssText = `margin-top: 0; margin-bottom: 20px; color: #333; font-family: Arial, sans-serif;`;

    popupContent.appendChild(closeButton);
    popupContent.appendChild(popupTitle);

    data.forEach(item => {
        const linkWrapper = document.createElement('a');
        linkWrapper.href = item.href;
        linkWrapper.style.cssText = `
            display: flex; align-items: center; margin-bottom: 12px; padding: 10px;
            border-radius: 8px; text-decoration: none; color: inherit; transition: background-color 0.3s;
        `;
        linkWrapper.onmouseover = () => { linkWrapper.style.backgroundColor = '#f4f4f4'; };
        linkWrapper.onmouseout = () => { linkWrapper.style.backgroundColor = 'transparent'; };

        const thumbnail = document.createElement('img');
        thumbnail.src = item.imgSrc;
        thumbnail.style.cssText = `width: 120px; height: auto; margin-right: 15px; border-radius: 4px; border: 1px solid #ddd;`;
        linkWrapper.appendChild(thumbnail);

        const linkText = document.createElement('span');
        linkText.textContent = item.text || item.href;
        linkText.style.cssText = `font-family: Arial, sans-serif; font-size: 14px; color: #0056b3;`;
        linkWrapper.appendChild(linkText);

        popupContent.appendChild(linkWrapper);
    });

    popupContainer.appendChild(popupContent);
    document.body.appendChild(popupContainer);
  };
  
  const findAndDisplayThumbs = () => {
    const thumbsBlock = document.querySelector('.THUMBS-BLOCK');
    
    if (loaderOverlay && loaderOverlay.parentNode) {
      loaderOverlay.parentNode.removeChild(loaderOverlay);
    }
    
    if (thumbsBlock) {
      const archiveItems = [];
      const links = thumbsBlock.querySelectorAll('a');
      
      links.forEach(link => {
        const img = link.querySelector('img');
        if(img) {
            let imgSrc = img.getAttribute('src');
            if (imgSrc && imgSrc.startsWith('/')) {
                imgSrc = 'https://archive.ph' + imgSrc;
            }

            archiveItems.push({
                href: link.href,
                imgSrc: imgSrc,
                text: link.textContent.trim()
            });
        }
      });
      
      if (archiveItems.length > 0) {
        createCustomPopup(archiveItems);
      }
    }
  };
  
  setTimeout(findAndDisplayThumbs, 4000);
}

document.addEventListener('DOMContentLoaded', () => {
    const mainView = document.getElementById('main-view');
    const resultsView = document.getElementById('results-view');
    const resultsList = document.getElementById('results-list');
    const backBtn = document.getElementById('backBtn');

    backBtn.addEventListener('click', () => {
        resultsView.style.display = 'none';
        mainView.style.display = 'block';
        resultsList.innerHTML = '';
    });

    document.getElementById('archiveBtn').addEventListener('click', async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        // Clean the URL: remove query parameters and fragments
        let cleanUrl = tab.url.split('?')[0].split('#')[0];
        
        mainView.style.display = 'none';
        resultsView.style.display = 'block';
        resultsList.innerHTML = `<div class="spinner-container"><div class="spinner"></div><p>Fetching archives...</p></div>`;

        const archiveUrl = `https://archive.ph/${encodeURIComponent(cleanUrl)}`;

        try {
            const response = await fetch(archiveUrl);
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }
            const htmlText = await response.text();
            
            const parser = new DOMParser();
            const doc = parser.parseFromString(htmlText, 'text/html');
            
            const thumbsBlock = doc.querySelector('.THUMBS-BLOCK');
            
            if (!thumbsBlock) {
                console.error("Could not find '.THUMBS-BLOCK'. The page structure may have changed, or a CAPTCHA was served.");
                console.log("Received HTML body:", doc.body.innerHTML);
                resultsList.innerHTML = '<p style="padding: 10px; text-align: center; color: #666;">No archives found for this page.<br><small>This can happen if the page has no archives or if a CAPTCHA was triggered.</small></p>';
                return;
            }

            const archiveItems = [];
            const links = thumbsBlock.querySelectorAll('a');
            links.forEach(link => {
                const img = link.querySelector('img');
                if (img) {
                    let imgSrc = img.getAttribute('src');
                    if (imgSrc && imgSrc.startsWith('/')) {
                        imgSrc = 'https://archive.ph' + imgSrc;
                    }

                    archiveItems.push({
                        href: link.href,
                        imgSrc: imgSrc,
                        text: link.textContent.trim()
                    });
                }
            });

            if (archiveItems.length === 0) {
                resultsList.innerHTML = '<p style="padding: 10px; text-align: center; color: #666;">No archives found in THUMBS-BLOCK.</p>';
                return;
            }
            
            // Reverse the array to show the latest archives first
            archiveItems.reverse();

            resultsList.innerHTML = '';
            archiveItems.forEach(item => {
                const itemDiv = document.createElement('div');
                itemDiv.className = 'result-item';
                
                const thumbnail = document.createElement('img');
                thumbnail.src = item.imgSrc;
                itemDiv.appendChild(thumbnail);

                const linkText = document.createElement('span');
                linkText.textContent = item.text || 'Archived Link';
                itemDiv.appendChild(linkText);

                itemDiv.addEventListener('click', () => {
                    openUrl(item.href);
                    window.close(); // Close the popup after a link is clicked
                });
                resultsList.appendChild(itemDiv);
            });

        } catch (error) {
            console.error('Failed to fetch or parse archive page:', error);
            resultsList.innerHTML = `<p style="padding: 10px; text-align: center; color: #842029;">Error fetching archives.<br><small>${error.message}</small></p>`;
        }
    });
});

document.getElementById('waybackBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await openLatestArchive(tab.url);
});

const loaderOverlay = document.getElementById('loaderOverlay');

document.getElementById('simulateBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const simulatorUrl = 'https://totheweb.com/learning_center/tools-search-engine-simulator/';
  const newTab = await chrome.tabs.create({ url: simulatorUrl });
  
  // Wait for the page to load and then inject content script
  chrome.scripting.executeScript({
    target: { tabId: newTab.id },
    function: simulateUrlWithOverlay,
    args: [tab.url]
  });
});

document.getElementById('readerBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const readerUrl = `read://${tab.url}`;
  await openUrl(readerUrl);
});

/* Commented out for now
document.getElementById('scrubbedBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  // Create a new tab with JavaScript disabled
  chrome.tabs.create({
    url: tab.url,
    // Open in a new tab
    active: true
  }, async (newTab) => {
    // Disable JavaScript for this tab
    await chrome.scripting.executeScript({
      target: { tabId: newTab.id },
      function: () => {
        // Remove all script tags
        const scripts = document.getElementsByTagName('script');
        while(scripts.length > 0) {
          scripts[0].parentNode.removeChild(scripts[0]);
        }
        // Remove all inline event handlers
        const all = document.getElementsByTagName('*');
        for (let i = 0; i < all.length; i++) {
          const element = all[i];
          const attrs = element.attributes;
          for (let j = attrs.length - 1; j >= 0; j--) {
            if (attrs[j].name.startsWith('on')) {
              element.removeAttribute(attrs[j].name);
            }
          }
        }
      }
    });
  });
});

document.getElementById('sandboxBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const sandboxUrl = chrome.runtime.getURL('sandbox.html') + '?url=' + encodeURIComponent(tab.url);
  chrome.tabs.create({ url: sandboxUrl });
});
*/

// Function to be injected into the simulator page
function simulateUrlWithOverlay(url) {
  // Create and inject the overlay immediately
  const overlay = document.createElement('div');
  overlay.id = 'botLoaderOverlay';
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: rgba(255, 255, 255, 0.9);
    z-index: 9999;
    display: flex;
    justify-content: center;
    align-items: center;
    font-family: Arial, sans-serif;
  `;
  
  const spinner = document.createElement('div');
  spinner.style.cssText = `
    border: 6px solid #f3f3f3;
    border-top: 6px solid #0078D4;
    border-radius: 50%;
    width: 40px;
    height: 40px;
    animation: spin 1s linear infinite;
  `;
  
  const text = document.createElement('div');
  text.textContent = 'Fetching your page...';
  text.style.cssText = `
    margin-top: 15px;
    font-size: 16px;
    color: #333;
    font-weight: 500;
  `;
  
  // Add CSS animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
  
  document.head.appendChild(style);
  overlay.appendChild(spinner);
  overlay.appendChild(text);
  document.body.appendChild(overlay);
  
  // Wait for the page to load
  setTimeout(() => {
    // Find the URL input field and the submit button by using their IDs
    const urlInput = document.querySelector('#url');
    const submitButton = document.querySelector('#submit');
    
    if (urlInput && submitButton) {
      // Set the URL and trigger the simulation
      urlInput.value = url;
      submitButton.click();
      
      // Remove the overlay after form submission
      setTimeout(() => {
        if (overlay.parentNode) {
          overlay.parentNode.removeChild(overlay);
        }
      }, 2000); // Give some time for the form submission to process
    } else {
      // If elements not found, remove overlay anyway
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    }
  }, 8000); // Wait 8 seconds for the page to load
}

// Save toggle state to chrome.storage
document.getElementById('newTabToggle').addEventListener('change', (event) => {
  chrome.storage.sync.set({ openInNewTab: event.target.checked });
});

// Load saved toggle state
chrome.storage.sync.get(['openInNewTab'], (result) => {
  if (result.openInNewTab !== undefined) {
    document.getElementById('newTabToggle').checked = result.openInNewTab;
  }
});